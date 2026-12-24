import json, re, collections, sys

rows = []

BAB = {
 'V1': 'Sinonim & Antonim', 'V2': 'Analogi Kata', 'V3': 'Sentence Completion',
 'E1': 'Reading Comprehension', 'E2': 'Structure & Written Expression', 'E3': 'Paragraf & Komposisi',
 'N1': 'Aritmetika & Soal Cerita', 'N2': 'Aljabar', 'N3': 'Barisan & Pola Bilangan',
 'N4': 'Geometri & Trigonometri', 'N5': 'Himpunan & Diagram Venn', 'N6': 'Data, Statistik & Peluang',
 'N7': 'Perbandingan Kuantitas',
 'L1': 'Silogisme & Deduksi', 'L2': 'Penalaran Kondisional', 'L3': 'Urutan, Jadwal & Susunan Duduk',
 'L4': 'Penalaran Kritis', 'L5': 'Logika Khusus: Keluarga, Arah, Kode & Odd-One-Out', 'L6': 'Figural (Gambar)',
 'S1': 'SJT (Situational Judgement)',
}
SUB = {
 'VERBAL.SINONIM':'V1','VERBAL.ANTONIM':'V1','VERBAL.ANALOGI':'V2','VERBAL.SENTENCE_COMPLETION':'V3',
 'ENGLISH.READING':'E1','ENGLISH.STRUCTURE':'E2','ENGLISH.PARAGRAF':'E3',
 'NUMERIK.ARITMETIKA':'N1','NUMERIK.ALJABAR':'N2','NUMERIK.BARISAN':'N3','NUMERIK.GEOMETRI':'N4',
 'NUMERIK.HIMPUNAN':'N5','NUMERIK.DATA':'N6','NUMERIK.PERBANDINGAN_KUANTITAS':'N7',
 'LOGIKA.SILOGISME':'L1','LOGIKA.KONDISIONAL':'L2','LOGIKA.URUTAN':'L3','LOGIKA.PENALARAN_KRITIS':'L4',
 'LOGIKA.HUBUNGAN_KELUARGA':'L5','LOGIKA.BAHASA_BUATAN':'L5','SJT.RANKING':'S1','SJT.SELECT_THREE':'S1',
}

def by_section(s):
    t = s.lower()
    R = [
     (r'figure reasoning|figural', 'L6'),
     (r'venn|set relationships|set theory|sets and|inclusion|fractions and sets|set and numerical', 'N5'),
     (r'reading|passage|cloze|biodiesel|hearing device|fasting|jindal|chronic stress', 'E1'),
     (r'word analog|verbal analog', 'V2'),
     (r'synonym|antonym|vocabular', 'V1'),
     (r'data interpretation|statistic|probab|graphic data|median|arithmetic mean|averages? ?$|mean and average', 'N6'),
     (r'blood relation|family relation|direction|code-language|coding|word substitution|color substitution', 'L5'),
     (r'seating|arrangement|schedul|ordering|order|ranking|timetable|race|tournament|sequenc(ing)? ?$|constraints|selection|assignment|assign|tenure|itinerary|matching|position|height|ordering|team|club', 'L3'),
     (r'conditional|implication', 'L2'),
     (r'syllogism|deduct', 'L1'),
     (r'geometry|trigonometry|surface areas|volume|triangle|circle|quadrilateral', 'N4'),
     (r'number sequence|numerical sequence|sequence reasoning|series|letter sequences|number patterns|visual number|diagram patterns|arithmetic sequences', 'N3'),
     (r'quantitative comparison|algebraic comparison|multi-criteria|number comparison|numerical comparison', 'N7'),
     (r'quadratic|linear|inequalit|function|exponent|algebra|polynomial|equation|radical|roots|proportion equations|parity|simultaneous|identities|substitution', 'N2'),
     (r'percent|ratio|rate|profit|discount|age|mixture|hcf|lcm|prime|divisib|calendar|clock|speed|work|wages|income|fraction|decimal|measurement|averages|number and operation|time zone|unit|arithmetic|price|loan', 'N1'),
    ]
    for pat, b in R:
        if re.search(pat, t): return b
    return None

def family(section):
    t=(section or '').lower()
    if re.search(r'logic|analytical|penalaran|deduct|syllog|reasoning —|seating|arrang|schedul',t) and not re.search(r'numerical|quantitative',t): return 'L'
    if re.search(r'numer|quantit|math|data|arith|algebra|percent|ratio|profit|fraction|set|prob|geometry|average|equation|speed|work|age',t): return 'N'
    return None

def by_stem(stem, section, ctx=''):
    raw=stem+' '+ctx; t = raw.lower(); sl=stem.lower(); fam=family(section)
    if re.search(r'original printed question|read the full question', t): return None
    logic_hint = re.search(r'premise|conclusions?:|statements?:|\bfollows?\b|must be true|cannot be concluded|can be concluded|what is the conclusion|the correct conclusion', sl)
    if fam in (None,'N') and not logic_hint:
        if re.match(r'^\s*[-\d\.\s,/x\(\)\+\u2212\u2026\?_]{8,}', stem) and ',' in stem: return 'N3'
        if re.search(r'triangle|circle|area of|perimeter|volume|angle|rectangle|square|hands of a clock', t): return 'N4'
        if re.search(r'probabilit|in how many (different )?ways|permutation|combination|median|standard deviation', t): return 'N6'
        if re.search(r'equation|solve|value of x|\bx\b|inequal|function|\bf\(x\)|quadratic', t): return 'N2'
        if fam=='N': return 'N1'
    if fam in (None,'L','N'):
        if re.search(r'^statement:|arguments?:|assumptions?:|weaken|strengthen|undermine|best supports|flaw', t): return 'L4'
        if re.search(r'\b(brother|sister|father|mother|uncle|aunt|nephew|niece|grandfather|grandmother|cousin|daughter|husband|wife)\b', t): return 'L5'
        if re.search(r'\b(north|south|east|west)\b|turns? (left|right)|different from the rest|does not belong|odd one', t): return 'L5'
        syl = re.search(r'\b(all|some|no|none|every|most|any)\b', sl) and (logic_hint or re.search(r'\b(are|is)\b', sl)) and not re.search(r'\d{2,}', sl)
        cond = re.search(r'^if .*then|\bif\b.*\bthen\b|contrapositive|only if|unless|\bif\b.*,', sl)
        arr = re.search(r'seated|seating|arrang|schedule|which day|who (is|sits|stands|gets|wins|has)|order of|finish(ed)? (first|last)|taller|shorter|older|youngest|oldest|immediately (to|after|before)|\bleft of\b|\bright of\b|can be chosen|must be chosen|match(es)?\b|tournament|points|position|rank|team|which (team|program|day|room|sport)|sits? (next|between)|next to|between', t)
        if ctx and not logic_hint and not re.search(r'\b(all|some|no|none)\b.*\b(are|is)\b', sl): return 'L3'
        if arr and not (syl and logic_hint): return 'L3'
        if cond: return 'L2'
        if syl or logic_hint: return 'L1'
        if fam=='L': return 'L3'
    if fam is None:
        if re.search(r'percent|%|ratio|profit|discount|speed|km/h|per hour|average', t): return 'N1'
    return None

BROAD = re.compile(r'^(logic|logical reasoning and syllogisms|deductive, conditional|logical reasoning and analysis|logic and syllogistic|quantitative and logical|logical and analytical|analytical reasoning$|potential academic test|numerical reasoning$|quantitative reasoning$|arithmetic and logical|numerical \d+|set and numerical)', re.I)

def classify(r):
    if r['sub'] in SUB: return SUB[r['sub']], 'sub'
    if r['sub'] == 'LAINNYA': 
        return by_stem(r['stem'], r['section'] or '', r.get('ctxtext','')) or None, 'stem'
    if r['section'] and BROAD.search(r['section']):
        b = by_stem(r['stem'], r['section'], r.get('ctxtext',''))
        if b: return b, 'stem'
    if r['section']:
        b = by_section(r['section'])
        if b: return b, 'section'
        b = by_stem(r['stem'], r['section'], r.get('ctxtext',''));
        if b: return b, 'stem'
        sec=(r['section'] or '').lower(); t=(r['stem']+' '+r.get('ctxtext','')).lower()
        if re.search(r'numerical|quantitative',sec) and not re.search(r'logical',sec): return 'N1','fallback'
        if re.search(r'logic|reasoning|analytical',sec):
            if re.search(r'if .*then|if .*,|only if|unless',t): return 'L2','fallback'
            if re.search(r'every|all |some |no |each ',t): return 'L1','fallback'
            return 'L3','fallback'
        return None, 'none'
    return by_stem(r['stem'], '', r.get('ctxtext','')), 'stem'

