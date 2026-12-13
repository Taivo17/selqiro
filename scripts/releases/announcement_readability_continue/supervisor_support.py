"""Compatibility bridge for the unchanged, mature process supervision modules."""
from selqiro_announcement_readability_support import Stop as ReadabilityStop, now


class Stop(ReadabilityStop):
    """Keep the original workflow's exception identity and the supervisor's code."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code


def require(condition, code):
    if not condition:
        raise Stop(code)
