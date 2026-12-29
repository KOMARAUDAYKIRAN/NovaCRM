"""Build the review ZIP without secrets or a network connection."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo
import csv

root = Path(__file__).resolve().parent
skill = root / 'lead-priorities'
files = ['SKILL.md', 'examples/demo.csv', 'examples/expected.md']
assert (skill/'SKILL.md').read_text().startswith('---\nname: lead-priorities\n')
with (skill/'examples/demo.csv').open(newline='') as f:
    rows = list(csv.DictReader(f))
assert rows[0]['email'].lower() == rows[1]['email'].lower()
def score(row):
    return {'New':10,'Contacted':35,'Qualified':60}[row['stage']] + 20*bool(row['email']) + 10*bool(row['company'])
assert [score(r) for r in rows if r['stage']!='Lost']==[90,55]
out = root / 'lead-priorities.zip'
with ZipFile(out,'w') as bundle:
    for name in files:
        bundle.writestr(ZipInfo(name), (skill/name).read_bytes())
with ZipFile(out) as bundle:
    assert bundle.testzip() is None and bundle.namelist()==files
print(out)
