from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from projects.models import Project
from django.db.models import Sum

@login_required
def comparison_tool(request):
    projects = Project.objects.all()
    comparison_data = []

    for p in projects:
        budget = getattr(p, 'budget', None)
        est = p.estimated_cost or (budget.total_allocated if budget else 0)
        
        spent = p.expenses.aggregate(total=Sum('amount'))['total'] or 0
        
        variance = 0
        if est > 0:
            variance = ((float(spent) - float(est)) / float(est)) * 100
        
        comparison_data.append({
            'project': p,
            'estimated_cost': est,
            'actual_cost': spent,
            'variance_percent': round(variance, 2),
            'completion': p.progress_percentage
        })

    return render(request, 'analytics/comparison.html', {'comparison_data': comparison_data})
