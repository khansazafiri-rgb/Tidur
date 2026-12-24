"""Pasangan terjemahan ID->EN untuk spesifikasi bab. L(id, en) mengembalikan teks Indonesia dan mencatat padanan Inggrisnya."""
PAIRS = {}
def L(i, e):
    if i in PAIRS and PAIRS[i] != e:
        print('KONFLIK terjemahan:', i[:60])
    PAIRS[i] = e
    return i
