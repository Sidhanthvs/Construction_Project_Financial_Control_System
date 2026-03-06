from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
import json
import joblib
import os
import numpy as np

# Load models once
model_dir = os.path.dirname(os.path.abspath(__file__))
cost_model_path = os.path.join(model_dir, 'cost_model.pkl')
duration_model_path = os.path.join(model_dir, 'duration_model.pkl')


cost_model = None
duration_model = None

try:
    cost_model = joblib.load(cost_model_path)
    duration_model = joblib.load(duration_model_path)
except Exception as e:
    print(f"Error loading models: {e}")

@csrf_exempt
def predict_budget(request):
    if request.method == 'POST':
        try:
            data = json.loads(request.body)
            area = float(data.get('area', 0))
            floors = int(data.get('floors', 1))
            location = int(data.get('location', 1)) # 0: Rural, 1: Semi, 2: Urban
            material_quality = int(data.get('material_quality', 1)) # 0: Low, 1: Std, 2: Premium
            structure_type = int(data.get('structure_type', 1)) # 0: Mixed, 1: RCC, 2: Steel

            if not cost_model or not duration_model:
                return JsonResponse({'error': 'Models not loaded'}, status=500)

            # Prepare Features
            X = np.array([[area, floors, location, material_quality, structure_type]])
            
            import warnings
            with warnings.catch_warnings():
                warnings.simplefilter('ignore')
                # Predict
                pred_cost = cost_model.predict(X)[0]
                pred_duration = duration_model.predict(X)[0]

            # Cost Breakdown (Static estimations typical for construction)
            breakdown = {
                'Structure': round(pred_cost * 0.40, 2),
                'Labour': round(pred_cost * 0.25, 2),
                'Materials': round(pred_cost * 0.20, 2),
                'Finishing': round(pred_cost * 0.10, 2),
                'Misc': round(pred_cost * 0.05, 2)
            }

            return JsonResponse({
                'estimated_cost': round(pred_cost, 2),
                'estimated_duration_months': int(round(pred_duration)),
                'breakdown': breakdown,
                'breakdown_percentages': {
                    'Structure': '40%',
                    'Labour': '25%',
                    'Materials': '20%',
                    'Finishing': '10%',
                    'Misc': '5%'
                }
            })
            
        except Exception as e:
            return JsonResponse({'error': str(e)}, status=400)
    
    return JsonResponse({'error': 'Method not allowed'}, status=405)
