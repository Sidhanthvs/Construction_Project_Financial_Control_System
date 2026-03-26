from django import template


register = template.Library()


def _format_indian_number(value):
    number = round(float(value), 2)
    sign = "-" if number < 0 else ""
    integer_part, decimal_part = f"{abs(number):.2f}".split(".")

    if len(integer_part) > 3:
        last_three = integer_part[-3:]
        leading = integer_part[:-3]
        groups = []
        while leading:
            groups.insert(0, leading[-2:])
            leading = leading[:-2]
        integer_part = ",".join(groups + [last_three])

    return f"{sign}{integer_part}.{decimal_part}"


@register.filter
def inr_indian(value):
    try:
        return _format_indian_number(value)
    except (TypeError, ValueError):
        return value


@register.filter
def inr_readable(value):
    try:
        number = float(value)
        detailed_value = _format_indian_number(value)
    except (TypeError, ValueError):
        return value

    absolute_value = abs(number)
    if absolute_value >= 10_000_000:
        return f"{detailed_value} Cr"
    if absolute_value >= 100_000:
        return f"{detailed_value} L"
    return detailed_value
