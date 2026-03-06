import json
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.shortcuts import get_object_or_404
from .models import Contractor, Expense, Payment
from projects.models import Project


# ─── HELPERS ─────────────────────────────────────────────────────────────────

def _contractor_to_dict(c):
    return {
        "id": c.id,
        "name": c.name,
        "contact": c.contact_details,
        "specialty": c.specialty,
    }


def _expense_to_dict(e):
    return {
        "id": e.id,
        "projectId": e.project_id,
        "projectName": e.project.name,
        "category": e.category,
        "amount": float(e.amount),
        "date": str(e.date),
        "description": e.description,
        "hasReceipt": bool(e.receipt),
    }


def _payment_to_dict(p):
    return {
        "id": p.id,
        "contractorId": p.contractor_id,
        "contractorName": p.contractor.name,
        "projectId": p.project_id,
        "projectName": p.project.name,
        "amount": float(p.amount),
        "date": str(p.date),
        "status": p.status,
    }


# ─── CONTRACTORS ──────────────────────────────────────────────────────────────

@csrf_exempt
def contractor_list(request):
    if request.method == 'GET':
        contractors = Contractor.objects.all()
        return JsonResponse([_contractor_to_dict(c) for c in contractors], safe=False)

    if request.method == 'POST':
        data = json.loads(request.body)
        c = Contractor.objects.create(
            name=data['name'],
            contact_details=data.get('contact', ''),
            specialty=data.get('specialty', ''),
        )
        return JsonResponse(_contractor_to_dict(c), status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def contractor_detail(request, pk):
    c = get_object_or_404(Contractor, pk=pk)

    if request.method == 'GET':
        return JsonResponse(_contractor_to_dict(c))

    if request.method == 'PUT':
        data = json.loads(request.body)
        c.name = data.get('name', c.name)
        c.contact_details = data.get('contact', c.contact_details)
        c.specialty = data.get('specialty', c.specialty)
        c.save()
        return JsonResponse(_contractor_to_dict(c))

    if request.method == 'DELETE':
        c.delete()
        return JsonResponse({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# ─── EXPENSES ────────────────────────────────────────────────────────────────

@csrf_exempt
def expense_list(request):
    if request.method == 'GET':
        expenses = Expense.objects.select_related('project').all()
        return JsonResponse([_expense_to_dict(e) for e in expenses], safe=False)

    if request.method == 'POST':
        data = json.loads(request.body)
        project = get_object_or_404(Project, pk=data['projectId'])
        e = Expense.objects.create(
            project=project,
            category=data.get('category', 'Misc'),
            amount=data['amount'],
            date=data['date'],
            description=data.get('description', ''),
        )
        return JsonResponse(_expense_to_dict(e), status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def expense_detail(request, pk):
    e = get_object_or_404(Expense.objects.select_related('project'), pk=pk)

    if request.method == 'GET':
        return JsonResponse(_expense_to_dict(e))

    if request.method == 'PUT':
        data = json.loads(request.body)
        if 'projectId' in data:
            e.project = get_object_or_404(Project, pk=data['projectId'])
        e.category = data.get('category', e.category)
        e.amount = data.get('amount', e.amount)
        e.date = data.get('date', str(e.date))
        e.description = data.get('description', e.description)
        e.save()
        return JsonResponse(_expense_to_dict(e))

    if request.method == 'DELETE':
        e.delete()
        return JsonResponse({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# ─── PAYMENTS ────────────────────────────────────────────────────────────────

@csrf_exempt
def payment_list(request):
    if request.method == 'GET':
        payments = Payment.objects.select_related('project', 'contractor').all()
        return JsonResponse([_payment_to_dict(p) for p in payments], safe=False)

    if request.method == 'POST':
        data = json.loads(request.body)
        project = get_object_or_404(Project, pk=data['projectId'])
        contractor = get_object_or_404(Contractor, pk=data['contractorId'])
        p = Payment.objects.create(
            project=project,
            contractor=contractor,
            amount=data['amount'],
            date=data['date'],
            status=data.get('status', 'Pending'),
        )
        return JsonResponse(_payment_to_dict(p), status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
def payment_detail(request, pk):
    p = get_object_or_404(Payment.objects.select_related('project', 'contractor'), pk=pk)

    if request.method == 'GET':
        return JsonResponse(_payment_to_dict(p))

    if request.method == 'PUT':
        data = json.loads(request.body)
        if 'projectId' in data:
            p.project = get_object_or_404(Project, pk=data['projectId'])
        if 'contractorId' in data:
            p.contractor = get_object_or_404(Contractor, pk=data['contractorId'])
        p.amount = data.get('amount', p.amount)
        p.date = data.get('date', str(p.date))
        p.status = data.get('status', p.status)
        p.save()
        return JsonResponse(_payment_to_dict(p))

    if request.method == 'DELETE':
        p.delete()
        return JsonResponse({'success': True})

    return JsonResponse({'error': 'Method not allowed'}, status=405)
