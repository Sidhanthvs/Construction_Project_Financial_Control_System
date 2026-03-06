import json
import os
import joblib
import numpy as np
from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.shortcuts import get_object_or_404
from .models import Project, Budget, EstimationLog
from .pdf_utils import generate_estimation_pdf


# ─── ML MODEL ────────────────────────────────────────────────────────────────

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'budget_model.pkl')
try:
    budget_model = joblib.load(MODEL_PATH)
except Exception:
    budget_model = None


def _project_to_dict(project):
    """Serialize a Project + Budget to a dict matching React's expected shape."""
    try:
        budget = project.budget
        material_cost = float(budget.material_cost)
        labour_cost = float(budget.labour_cost)
        equipment_cost = float(budget.equipment_cost)
        misc_cost = float(budget.miscellaneous_cost)
        total_budget = material_cost + labour_cost + equipment_cost + misc_cost
    except Exception:
        material_cost = labour_cost = equipment_cost = misc_cost = total_budget = 0

    # Total actual spending (sum of expenses)
    total_spent = sum(float(e.amount) for e in project.expenses.all())

    return {
        "id": project.id,
        "name": project.name,
        "client": project.client_name,
        "startDate": str(project.start_date),
        "endDate": str(project.end_date),
        "status": project.status,
        "stage": project.stage,
        "progressPercentage": project.progress_percentage,
        "location": project.location or "",
        "area": float(project.area) if project.area else None,
        "totalBudget": total_budget,
        "materialCost": material_cost,
        "labourCost": labour_cost,
        "equipmentCost": equipment_cost,
        "miscCost": misc_cost,
        "totalSpent": total_spent,
    }


# ─── PROJECT CRUD ─────────────────────────────────────────────────────────────

@csrf_exempt
def project_list_api(request):
    """GET /api/projects/  — list all projects
       POST /api/projects/ — create a project"""
    if request.method == 'GET':
        projects = Project.objects.prefetch_related('expenses').all()
        return JsonResponse([_project_to_dict(p) for p in projects], safe=False)

    if request.method == 'POST':
        data = json.loads(request.body)
        project = Project.objects.create(
            name=data['name'],
            client_name=data.get('client', ''),
            start_date=data['startDate'],
            end_date=data['endDate'],
            status=data.get('status', 'planning'),
        )
        Budget.objects.create(
            project=project,
            material_cost=data.get('materialCost', 0),
            labour_cost=data.get('labourCost', 0),
            equipment_cost=data.get('equipmentCost', 0),
            miscellaneous_cost=data.get('miscCost', 0),
        )
        return JsonResponse(_project_to_dict(project), status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def project_detail_api(request, pk):
    """GET /api/projects/<pk>/   — retrieve
       PUT /api/projects/<pk>/   — update
       DELETE /api/projects/<pk>/— delete"""
    project = get_object_or_404(Project.objects.prefetch_related('expenses'), pk=pk)

    if request.method == 'GET':
        return JsonResponse(_project_to_dict(project))

    if request.method == 'PUT':
        data = json.loads(request.body)
        project.name = data.get('name', project.name)
        project.client_name = data.get('client', project.client_name)
        project.start_date = data.get('startDate', str(project.start_date))
        project.end_date = data.get('endDate', str(project.end_date))
        project.status = data.get('status', project.status)
        project.save()

        # Update budget
        try:
            budget = project.budget
        except Budget.DoesNotExist:
            budget = Budget(project=project)
        budget.material_cost = data.get('materialCost', budget.material_cost)
        budget.labour_cost = data.get('labourCost', budget.labour_cost)
        budget.equipment_cost = data.get('equipmentCost', budget.equipment_cost)
        budget.miscellaneous_cost = data.get('miscCost', budget.miscellaneous_cost)
        budget.save()
        return JsonResponse(_project_to_dict(project))

    if request.method == 'DELETE':
        project.delete()
        return JsonResponse({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# ─── DASHBOARD SUMMARY ────────────────────────────────────────────────────────

@csrf_exempt
def dashboard_api(request):
    """GET /api/dashboard/ — aggregate stats for the React dashboard"""
    from finance.models import Expense, Payment, RiskAlert

    projects = list(Project.objects.prefetch_related('expenses', 'budget').all())
    expenses = Expense.objects.all()
    payments = Payment.objects.all()

    total_budget = 0
    for p in projects:
        try:
            total_budget += float(p.budget.total_allocated)
        except Exception:
            pass

    total_spent = sum(float(e.amount) for e in expenses)
    pending_payments = payments.filter(status='Pending').count()

    # Budget vs actual per project (top 6)
    budget_vs_actual = []
    for p in projects[:6]:
        try:
            budget_total = float(p.budget.total_allocated)
        except Exception:
            budget_total = 0
        spent = sum(float(e.amount) for e in p.expenses.all())
        budget_vs_actual.append({
            'name': p.name[:20],
            'Budget': round(budget_total / 1_000_000, 2),
            'Actual': round(spent / 1_000_000, 2),
        })

    # Expense distribution
    from django.db.models import Sum
    dist = expenses.values('category').annotate(total=Sum('amount'))
    expense_dist = [
        {'name': d['category'], 'value': float(d['total'])}
        for d in dist
    ]

    alerts = []
    # Over-budget project alerts
    for p in projects:
        try:
            budget_total = float(p.budget.total_allocated)
        except Exception:
            budget_total = 0
        spent = sum(float(e.amount) for e in p.expenses.all())
        if budget_total > 0 and spent > budget_total:
            alerts.append({
                'type': 'danger',
                'message': f'Budget Overrun: {p.name} — overspent by ₹{(spent - budget_total):,.0f}'
            })

    if pending_payments:
        alerts.append({
            'type': 'warning',
            'message': f'Pending Contractor Payments: {pending_payments} payment(s) awaiting approval'
        })

    return JsonResponse({
        'totalBudget': total_budget,
        'totalSpent': total_spent,
        'remainingBudget': total_budget - total_spent,
        'pendingPayments': pending_payments,
        'budgetVsActual': budget_vs_actual,
        'expenseDistribution': expense_dist,
        'alerts': alerts,
    })


# ─── ML PREDICT + REPORT (kept for projects/api/predict) ─────────────────────

COST_CONFIG = {
    "baseRate": {"Kochi": 2200, "Trivandrum": 2100, "Bangalore": 2500},
    "soilImpact": {"Normal": 1.0, "Soft": 1.15, "Rocky": 1.10},
    "finishingMultiplier": {"Basic": 0.8, "Standard": 1.0, "Premium": 1.3, "Luxury": 1.6},
    "addOnCosts": {"lift": 500000, "solar": 250000, "generator": 150000, "landscaping": 100000},
}


def calculate_rule_based(data):
    area = float(data.get('area', 0))
    base_rate = COST_CONFIG['baseRate'].get(data.get('location', 'Kochi'), 2000)
    soil_mult = COST_CONFIG['soilImpact'].get(data.get('soilType', 'Normal'), 1.0)
    finish_mult = COST_CONFIG['finishingMultiplier'].get(data.get('finishType', 'Standard'), 1.0)
    base_cost = area * base_rate * soil_mult * finish_mult
    total_addons = sum(COST_CONFIG['addOnCosts'].get(a, 0) for a in data.get('addOns', []))
    return base_cost + total_addons


@csrf_exempt
def predict_budget(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    try:
        data = json.loads(request.body)
        rule_based_cost = calculate_rule_based(data)
        ml_cost = None
        confidence = 0

        if budget_model:
            try:
                import pandas as pd
                df = pd.DataFrame([{
                    'area': float(data.get('area', 0)),
                    'location': data.get('location', 'Kochi'),
                    'build_type': data.get('buildingType', 'Residential'),
                    'soil_type': data.get('soilType', 'Normal'),
                    'finish_type': data.get('finishType', 'Standard'),
                    'floors': int(data.get('floors', 1)),
                    'add_ons_count': len(data.get('addOns', [])),
                }])
                prediction = budget_model.predict(df)[0]
                ml_cost = max(0, float(prediction))
                confidence = 85
            except Exception as e:
                print("ML Error:", e)

        log = EstimationLog.objects.create(
            input_parameters=data,
            rule_based_result=rule_based_cost,
            ml_result=ml_cost,
        )
        return JsonResponse({
            'ruleBasedCost': rule_based_cost,
            'predictedCost': ml_cost,
            'confidenceScore': confidence,
            'logId': log.id,
        })
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=400)


def download_report(request):
    log_id = request.GET.get('logId')
    if not log_id:
        return HttpResponse("logId is required", status=400)
    log_instance = get_object_or_404(EstimationLog, id=log_id)
    pdf = generate_estimation_pdf(log_instance)
    response = HttpResponse(pdf, content_type='application/pdf')
    response['Content-Disposition'] = f'attachment; filename="estimation_report_{log_id}.pdf"'
    return response
