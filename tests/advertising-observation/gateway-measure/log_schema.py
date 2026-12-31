"""Explicit runtime event schema. Only fixed labels and bounded counters."""

SHAPES = frozenset("""
ALL_LOCKED roles traffic_before_grant
APPROVAL_CHECK index action state
APPROVAL_PASS state decisions lookup_jobs reservations new_grants replayed reread published
APPROVAL_STOP case grants tcp tls valid_get packets handoffs approvals retries
B6_STOP reason observer_exit roles_exit_zero grants valid_get released_results retries
CAL_PASS phase allowed denied error packets forbidden drops synthetic_local synthetic_rx synthetic_tx
CAL_STOP phase missing grants valid_get released_results retries
CAL_UNAVAILABLE phase reason
CANARY_ISOLATED uid gid probes key data unix owners
CANARY_PASS targets controls arrivals_in_window dns_tcp dns_udp metadata_http
CANCEL_PASS stopped_roles analyzer_eof analyzer_bytes broker_results
PRECHECK_REJECT cause
TLS_REJECT cause writes
TLS_ORIGIN tcp hello http bytes
ORIGIN_EMPTY tcp tls valid_get
METER_EMPTY packets rx tx drops
C2_STOP case roles grants tcp http handoffs released_results retries
FINAL_CONTROL tcp tls final_get
FINAL_COUNT baseline total source_get final_get
FINAL_PEER index distinct unchanged state
C4_PASS case source_get final_get approvals
ADMIN_ACCESS users queue_denied detail_denied photo_denied ai_denied link_denied approval_denied owner_limited peer_empty admin_control
HELD_ACCESS users detail_denied admin_control
ADMIN_LOST requested exit reply
ADMIN_READ state fresh_clients exact_version readonly_audit
ADMIN_IDLE tcp tls http packets drops
C5_PASS case admin_calls saved retries grants requests published
CLEAN containers_removed tmp_empty shm_empty traces_removed
CONFIRMATION_LOST requested exit reply
COUNT_CHECK live packets kernel interface drops
HELD_PARTIAL valid_get body declared in_flight_checks
HELD_PASS grants valid_get body declared retries final_meter
HELD_PASS grants valid_get http_bytes retries final_meter
HELD_PENDING valid_get http_bytes in_flight_checks
LATE_PASS grants valid_get handoffs retries final_meter
PERMIT_PAIR take_waiters leases take_denied same_lease_waiters armed arm_denied
PERMIT_PASS grants tcp http usage new_grants retries
PERMIT_IDLE tcp tls http packets drops
PERMIT_LOST writer_exit committed
PERMIT_RECOVERED fresh_clients lease_unexpired old_lease new_grants published
PERMIT_STOP case grants tcp http old_lease new_grants retries
HANDOFF_ORIGIN tcp eof bytes
HANDOFF_STOP broker_exit grants tcp tls http released_results retries
PENDING_ORIGIN tcp tls valid_get http_bytes retries
PENDING_STOP gateway_exit grants tcp tls http released_results retries
METER_HANDOFF syn forbidden unexpected packets rx tx drops payload
MEASURE_PASS before_grant_stop pending_stop partial_stop late_stop silent_stop normal missing_pre_stop missing_post_stop missing_trace_stop duplicate_stop missing_mid_stop missing_end_stop reset_stop unattributed_stop redirect_stop approval_edit_stop interrupted_stop review_cases startup_stop tls_stop permit_cases final_cases admin_cases
METER_PASS syn forbidden unexpected packets rx tx drops
METER_READY target_network observer_shared_net_only
METER_STOP @missing_ack grants packets requests
OMISSION_ARMED after_prefix
ORIGIN_PASS tcp tls valid_get canary_controls canary_arrivals
PG_RECOVERY immediate same_data new_pid redo connections
POLICY_READY setup_removed opener port
PREFIX_RECEIVED body declared tls
PRE_RECHECK state decisions lookup_jobs reservations new_grants replayed reread published
RECHECK_PASS case outcome fresh_lookup simulated held_until_confirm held_final admin_commands readonly_checks retries new_grants extra_requests published
RECHECK_STEP index action state
RECOVERY_PASS phase fresh_clients lease_unexpired raw_clear masked old_lease new_grants replays published
REDIRECT_ORIGIN exact_request extra_bytes
REDIRECT_REJECT case status reason publishable can_navigate
REDIRECT_SENT case status body
REDIRECT_STOP case status reason grants tcp tls valid_get extra_connections extra_requests analyzer_bytes broker_results approvals retries
REJECTED_TREE case roles exits missing result
ROLES_PASS roles checks db_owner key_owner unexpected_db grants
SHARED_URL_PASS case reviews owners admins same_url prior_rule_accepted_b recheck_b approval_replay_b result_masked_b substituted_origin old_result_on_fresh_job cross_confirmations hold_unchanged old_results_retired cross_receipts_tested cross_receipts
SILENT_PASS omitted grants valid_get handoffs retries final_meter
SPLIT_PASS body result
TAIL_METER_STOP exit
TAIL_QUEUED sent client_unread same_socket
TAIL_RECEIVED validated meter_exited
TRACE_PASS tcp_attempts denied errno allowed dns_tcp dns_udp_socket metadata_tcp
TRANSFER_PASS opener_rights broker_forward gateway_receive cookie_checks tls_directions
TREE_PASS roots children threads exits child_denied gaps
IDENTITY_PASS roots children tasks events independent_roots missing conflicts
WATCH_PASS rounds roles child_denied grants
WATCH_REJECT uid reason
WATCH_STOP_PASS case grants packets valid_get released_results retries
WATCH_STOP_PASS case grants valid_get handoffs released_results retries
WORK_REJECTED floor interface @LEDGER @12 packets kernel rx tx drops extra syn reply
WRITER_STOP phase exit committed
LOG_PASS db restart error_probes traces docker_logs_disabled extra_output
""".strip().splitlines())

ENUMS = {
    'action': 'prepare_admin prepare_final prepare_distinct check_distinct arm arm_pair prepare_pair remove_lease check_removed revoke_admin check_revoked deny early edit finish_clean finish_failure finish_threat inspect inspect_check prepare prepare_review read_receipt recover release replay reread restore start_check'.split(),
    'cause': 'missing_guard bad_env failed_check ERR_TLS_CERT_ALTNAME_INVALID DEPTH_ZERO_SELF_SIGNED_CERT'.split(),
    'case': 'admin_saved admin_aborted final_direct final_blocked permit_cancelled permit_revoked missing_guard bad_env failed_check tls_name tls_cert approval_changed approval_restored duplicate missing_end missing_mid missing_trace redirect_http redirect_local redirect_loop redirect_metadata redirect_network_path redirect_origin redirect_port redirect_relative review_abort review_confirmed review_failure review_threat'.split(),
    'data': 'EACCES'.split(),
    'dns_udp_socket': 'EPERM'.split(),
    'errno': 'EACCES'.split(),
    'error': 'EACCES'.split(),
    'final_meter': 'mismatch unavailable'.split(),
    'gid': '12011'.split(),
    'key': 'EACCES'.split(),
    'metadata_tcp': '80,18443'.split(),
    'opener': '127.0.0.1'.split(),
    'outcome': 'CONFIRMED FAILED THREAT UNPROVEN'.split(),
    'owners': '2 ok'.split(),
    'phase': 'before_commit before_write post pre'.split(),
    'port': '18443'.split(),
    'reason': 'counter-reset incomplete invalid_location meter_killed origin_changed redirect_loop sequence trace_required unattributed'.split(),
    'result': 'manual_review_required withheld'.split(),
    'state': 'APPROVED REMOVED REVOKED ARMED AWAITING CONFIRMED CURRENT EARLY FAILED FINISHED HELD INTERRUPTED PAIRED_RUNNING PENDING STALE THREAT UNPROVEN'.split(),
    'target_network': 'none'.split(),
    'tls': '0 1 verified'.split(),
    'uid': '12003 12004 12011'.split(),
    'unix': 'EACCES'.split(),
}
