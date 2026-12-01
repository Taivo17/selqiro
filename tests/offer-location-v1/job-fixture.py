"""Compose a disposable job/location fixture from the accepted real SQL bodies.

No network, credentials, database process or source mutations. Print the composed
SQL for the isolated native runner. The accepted synthetic job fixture documents
its Auth UID and unrelated Storage readiness substitutes; all job authority,
content, policy, CAS, writes and receipt bodies remain real.
"""
from pathlib import Path


def fixture_sql(root=None):
    root = Path(root) if root is not None else Path(__file__).resolve().parents[2]
    def read(name):
        return (root / name).read_text()
    profile = read('supabase/releases/profile-location-v1/changes.sql')
    delimiter = 'CREATE FUNCTION public.get_my_profile_editor_v2('
    if profile.count(delimiter) != 1:
        raise ValueError('profile_core_boundary_changed')
    # Includes the real coarse validator/tables, account/owner admission, invalidation
    # and one-use service-only prepare RPC. No profile editor snapshots are needed.
    profile_core = profile.split(delimiter)[0]
    return '\n'.join([
        read('supabase/releases/account-job-write-fence-v1/tests/fixture.sql'),
        read('supabase/releases/account-job-write-fence-v1/account-availability.sql'),
        read('supabase/releases/account-job-write-fence-v1/mutate.sql'),
        'ALTER TABLE public.identity_profiles ADD COLUMN country text, ADD COLUMN city text;',
        profile_core,
        read('supabase/releases/offer-location-v1/01_common.sql'),
        read('supabase/releases/offer-location-v1/04_job.sql'),
    ])


if __name__ == '__main__':
    print(fixture_sql())
