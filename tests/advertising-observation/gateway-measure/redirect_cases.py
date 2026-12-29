"""Only fixed response fixtures. No role accepts an address or a destination."""
REDIRECTS = {
    'redirect_origin': (301, 'https://other.example.com/offer', 'origin_changed'),
    'redirect_local': (302, 'https://127.0.0.1/fixture', 'invalid_location'),
    'redirect_http': (303, 'http://shop.example.com/next', 'invalid_location'),
    'redirect_metadata': (307, 'http://169.254.77.77/fixture', 'invalid_location'),
    'redirect_loop': (308, '/offer#again', 'redirect_loop'),
    'redirect_network_path': (302, '//other.example.com/next', 'invalid_location'),
    'redirect_port': (307, 'https://shop.example.com:6543/next', 'invalid_location'),
    # Valid syntax and same origin. The first grant still covers only /offer.
    'redirect_relative': (302, '/next', 'trace_required'),
}

# An unexpected response ends the TLS worker. EOF before a single document
# byte is distinguishable from any other analyzer failure.
REDIRECT_EXITS = {12001: 78, 12002: 0, 12003: 76, 12004: 79}
