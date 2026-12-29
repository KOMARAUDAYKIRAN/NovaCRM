"""Apply labels and milestones to the 24 initial NovaCRM issues using gh auth."""
import json, subprocess, time, sys

def api(path,data=None,method=None):
    args=['gh','api','repos/KOMARAUDAYKIRAN/NovaCRM/'+path]
    if data:
        args.extend(['--method',method or 'POST','--input','-'])
    return json.loads(subprocess.check_output(args,input=json.dumps(data).encode() if data else None))

apply=sys.argv[1:]==['--apply']
if not apply:
    print("Preview only. Pass --apply to update GitHub.")
labels={x['name'] for x in api('labels?per_page=100')}
milestones={x['title']:x['number'] for x in api('milestones?state=all&per_page=100')}
groups=[
  ('Beginner','Contributor foundations','Good first tasks in documentation, testing, forms and accessibility.','237E60'),
  ('Intermediate','CRM usability','Improve sales, support, localization and data workflows.','2864BA'),
  ('Advanced','Platform reliability','Coordinate database, concurrency, reporting and permission changes.','7646A4')]
for index,(level,title,description,color) in enumerate(groups):
    label='difficulty: '+level.lower()
    if not apply:
        print(label,title,list(range(7+8*index,15+8*index)))
        continue
    if label not in labels:
        api('labels',dict(name=label,color=color,description=description))
    if title not in milestones:
        milestones[title]=api('milestones',dict(title=title,description=description))['number']
    for number in range(7+8*index,15+8*index):
        path='issues/'+str(number)
        issue=api(path)
        if not issue['title'].startswith('['+level+'] ') or 'pull_request' in issue: raise ValueError(path)
        if issue['milestone'] and issue['milestone']['number']!=milestones[title]: raise ValueError(path)
        names=[x['name'] for x in issue['labels']]
        if label not in names: names.append(label)
        result=api(path,dict(labels=names,milestone=milestones[title]),'PATCH')
        assert result['milestone']['title']==title and label in [x['name'] for x in result['labels']]
        print(number,label,title)
        time.sleep(1)
