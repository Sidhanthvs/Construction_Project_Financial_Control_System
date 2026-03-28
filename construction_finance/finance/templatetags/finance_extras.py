from django import template

register = template.Library()


@register.filter
def format_currency(value):
    """
    Format currency values in Indian standards (Lakh and Crore)
    Examples: ₹0, ₹50000, ₹1.50L, ₹2.00Cr
    """
    try:
        value = float(value)
    except (TypeError, ValueError):
        return value

    if value == 0:
        return '₹0'

    # For values less than 1 lakh (100,000)
    if value < 100_000:
        return f'₹{value:.0f}'

    # For values less than 1 crore (10,000,000) - show in lakhs
    if value < 10_000_000:
        return f'₹{(value / 100_000):.2f}L'

    # For values 1 crore and above - show in crores
    return f'₹{(value / 10_000_000):.2f}Cr'
