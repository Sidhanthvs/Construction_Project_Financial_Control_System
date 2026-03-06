import io
from django.http import HttpResponse
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from django.utils import timezone

def generate_estimation_pdf(log_instance):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=72, leftMargin=72, topMargin=72, bottomMargin=18)
    
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='Center', alignment=1))
    
    Story = []
    
    # Title
    Story.append(Paragraph("Construction Budget Estimation Report", styles['Title']))
    Story.append(Paragraph(f"Date: {timezone.now().strftime('%Y-%m-%d %H:%M')}", styles['Normal']))
    Story.append(Spacer(1, 12))
    
    # Inputs Selected
    Story.append(Paragraph("Inputs Selected:", styles['Heading2']))
    params = log_instance.input_parameters
    inputs_data = [
        ["Area (sq.ft)", str(params.get('area', 'N/A'))],
        ["Location", str(params.get('location', 'N/A'))],
        ["Building Type", str(params.get('buildingType', 'N/A'))],
        ["Soil Type", str(params.get('soilType', 'N/A'))],
        ["Floors", str(params.get('floors', 'N/A'))],
        ["Finish Type", str(params.get('finishType', 'N/A'))],
        ["Add-ons", ", ".join(params.get('addOns', [])) if params.get('addOns') else "None"],
    ]
    t = Table(inputs_data, colWidths=[150, 250])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.whitesmoke),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.black),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('GRID', (0, 0), (-1, -1), 1, colors.silver),
        ('PADDING', (0, 0), (-1, -1), 6),
    ]))
    Story.append(t)
    Story.append(Spacer(1, 24))
    
    # Results
    Story.append(Paragraph("Cost Breakdown & Comparison:", styles['Heading2']))
    
    rule_cost = f"${log_instance.rule_based_result:,.2f}" if log_instance.rule_based_result else "N/A"
    ml_cost = f"${log_instance.ml_result:,.2f}" if log_instance.ml_result else "N/A"
    
    results_data = [
        ['Estimation Method', 'Estimated Cost'],
        ['Standard (Rule-Based)', rule_cost],
        ['Smart (AI Predicted)', ml_cost]
    ]
    
    t2 = Table(results_data, colWidths=[200, 200])
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1f2937')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
    ]))
    Story.append(t2)
    Story.append(Spacer(1, 48))
    
    # Logo Placeholder / Footer
    Story.append(Paragraph("Smart Construction System - Generated automatically", styles['Center']))
    
    doc.build(Story)
    
    pdf = buffer.getvalue()
    buffer.close()
    return pdf
