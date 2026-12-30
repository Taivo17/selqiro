"""Named offline rejection cases. None can produce an observation."""
PRECHECK = ('missing_guard', 'bad_env', 'failed_check')
TLS_ERRORS = {
    'tls_name': 'ERR_TLS_CERT_ALTNAME_INVALID',
    'tls_cert': 'DEPTH_ZERO_SELF_SIGNED_CERT',
}
CASES = (*PRECHECK, *TLS_ERRORS)
START_EXITS = {12001:78, 12002:0, 12003:78, 12004:78}
TLS_EXITS = {12001:78, 12002:0, 12003:76, 12004:78}
EMPTY_SERVER = 'ORIGIN_EMPTY tcp=0 tls=0 valid_get=0'
EMPTY_METER = 'METER_EMPTY packets=0 rx=0 tx=0 drops=0'
TLS_SERVER = 'TLS_ORIGIN tcp=1 hello=1 http=0 bytes=0'


def rejection(case):
    if case in PRECHECK:
        return 'PRECHECK_REJECT cause='+case
    return 'TLS_REJECT cause='+TLS_ERRORS[case]+' writes=0'


def result(case):
    if case not in CASES:
        raise ValueError('unknown C2 case')
    count = int(case in TLS_ERRORS)
    return (f'C2_STOP case={case} roles=4 grants={count} tcp={count} '
            'http=0 handoffs=0 released_results=0 retries=0')
