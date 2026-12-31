"""Audit only. No path here can authorize a different layer or update image_catalog.

Cross-build comparison from GitHub job 164095545989 against 164095545554
and 164095546059. The two references passed the complete raw catalog.
ORDINARY lists only path fingerprints for the 14 additional non-markers.
COMMON commits to the sorted (path hash + full entry hash) records of all
six reference layers except their separately accounted deletion markers.
"""
ORDINARY = {
    12: [
        "30ccd2e25c891f8a8be5e237247a16545a288ec57f197761a98a70b0e36072e0"
    ],
    14: [
        "9f5f0c94c6d779193fafbb0ae644379e70f056f522db890994017a1b759616d2"
    ],
    15: [
        "30ccd2e25c891f8a8be5e237247a16545a288ec57f197761a98a70b0e36072e0"
    ],
    16: [
        "0fcb3db9e4d47a55f42ce3ab875d3591ee50808fd6eeddcc171a4fed639f6437",
        "195ddc4dd5bdeaa8c4fcd6a97d3daffd6707dd23e74f446cfdc93650ae4e212e",
        "345219a160d6d4c41ba34b898d1c1db438d3e948e87150338c4c1c904f90f97e",
        "ada9b59f8bf96be206a523fd383af705717087cfce538ba23f8c84b380b720ad",
        "cc1f969c511dd031816acb3abc3db856538e9529171db4f17b95e007169dcadf",
        "d055e88e925b0a726ab53a82cc39581b1b474d0b147c08ce075df6304228be8c",
        "d471c79e51fa10357a946f1f220bb56bbc0bd7286e22f70ecb21f5daddbdf3c5",
        "fdd97ea0d38595ea0db7b36eae56294279762902306a30115926b90ad4e14120"
    ],
    17: [
        "9f5f0c94c6d779193fafbb0ae644379e70f056f522db890994017a1b759616d2"
    ],
    20: [
        "381d3ea9e66ac7d1ad77968211568a8eb312d8fabe3d10d2c5951c5eed0935cf",
        "9f5f0c94c6d779193fafbb0ae644379e70f056f522db890994017a1b759616d2"
    ]
}
COMMON = {
    12: "38fc5e80ddf89d2574d7b92541182f456981317b8490e9e28220f7c079d68498",
    14: "065953e785d12413c8810ee22de2b4fc8ad06edf9fac6c7f3a08abb8f7637a0b",
    15: "c64bef0dab07a6114916628a23f5889d0fb449f119a9e137546678096e3a360a",
    16: "ce21a146870a6c996ccdfcdad9b24c7651dd12c781b9df9135e5ed907e97edaf",
    17: "9cf5523fdd44c3388726bf6291e2e1c63312d069c9e28d1d7d89be683d830eee",
    20: "dbbeea1cd3311337b248157d83f4dba42acd59e131801276ad6574feab921e9f"
}
DELETIONS = 'f477e1af86be5956662c0b7d93763a6be157b81f72aa3590a0e9ee21ef0aa2f0'
OPAQUE = 'b0cf499d9be85b033394a5ccfcd9d1d914d96b9b7221fa05cc5fa9fb6e2a5d79'
