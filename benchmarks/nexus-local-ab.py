from pathlib import Path
import argparse
from hashlib import sha256
from concurrent.futures import ThreadPoolExecutor
import subprocess, json, os, time

repo=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description="Prepare or run the frozen Nexus context-only comparison. No project code is executed.")
parser.add_argument("source", type=Path, help="unmodified, pinned Nexus checkout")
parser.add_argument("out", type=Path, help="new output directory")
parser.add_argument("--prepare-only", action="store_true", help="save prompts and plan; do not generate")
parser.add_argument("--cli", type=Path, help="llama-cli b6500")
parser.add_argument("--model", type=Path, help="fixed Qwen Q4_K_M GGUF")
parser.add_argument("--offline-wrapper", type=Path, help="Python script executing argv[1:] after denying and testing IPv4/IPv6 socket creation")
args=parser.parse_args()
if not args.prepare_only and not all([args.cli, args.model, args.offline_wrapper]):
    parser.error("generation requires cli, model and a separately verified offline wrapper")
if not args.prepare_only:
    with args.model.open('rb') as data:
        from hashlib import file_digest
        if file_digest(data,'sha256').hexdigest()!='cc324af070c2ecbfd324a30884d2f951a7ff756aba85cb811a6ec436933bb046':
            parser.error("model hash does not match frozen run")
original=args.source/'docs/.vitepress/theme/components/FlowPlayground.vue'
styles=args.source/'docs/.vitepress/theme/styles/widgets.css'
task=(repo/'benchmarks/tasks/nexus-flow-tabs.md').read_text(encoding='utf-8')
rules=[]
for slug,start,last in [('magpie-motion',1,4),('magpie-interaction',1,2),('magpie-layout',1,4)]:
    lines=(repo/'skills'/slug/'SKILL.md').read_text(encoding='utf-8').splitlines()
    rows=[next(line for line in lines if line.startswith(f'{i}. ')) for i in range(start,last+1)]
    rules.append(slug+'\n'+'\n'.join(rows))
skills='\n\n'.join(rules)
base=task+'\n\n交付格式：只返回一个完整的 `vue` fenced code block（文件的完整内容，不使用省略号，不增加说明）。保留原来两个模式的 ID 及可见名称。附带既有样式仅供参考，新样式限定在组件内。\n\n原组件：\n'+original.read_text(encoding='utf-8')+'\n\n既有样式节选：\n'+'\n'.join(styles.read_text(encoding='utf-8').splitlines()[213:302])
plan=[('K4P','A',19),('T7Q','B',19),('B8E','B',37),('J2Z','A',37),('H6C','B',83),('M3W','A',83)]
out=args.out.resolve()
def digest(t):
    return sha256(t.encode()).hexdigest()
def prompt(group):
    ctx=('\n\n可用 UI 技能摘录（作为参考，不是测试答案）：\n'+skills) if group=='B' else ''
    return '<|im_start|>system\n你是一个维护现有 Vue 工程的前端开发者。\n<|im_end|>\n<|im_start|>user\n'+base+ctx+'<|im_end|>\n<|im_start|>assistant\n'
def save(path,text):
    path.write_text(text,encoding='utf-8')
if (digest(prompt('A')), digest(prompt('B'))) != (
    '981e9f95a0e276d28cc995a72bfcb892009c196c1f926d2ee3e36ab89edf1fdf',
    '3db78b49d9be423c5cc04a025268a5c766a73a609e98d22444fe13d5c682e571'):
    parser.error("prompt inputs no longer match the frozen run; check Nexus and Skills revisions")
out.mkdir(exist_ok=False)
save(out/'locked.json',json.dumps({'model_sha256':'cc324af070c2ecbfd324a30884d2f951a7ff756aba85cb811a6ec436933bb046','model_commit':'f86cb2c1fa58255f8052cc32aeede1b7482d4361','runtime':'6500 (a7a98e0f)','plan':plan,'task_sha256':digest(task),'project_source_sha256':digest(original.read_text(encoding='utf-8')),'context_sha256':digest(skills),'inputs':{k:digest(prompt(k)) for k in ['A','B']},'output_max':2200,'context_max':8192,'temperature':0.35,'threads':4,'timeout_seconds':150},indent=2)+'\n')

def run(case):
    sid,group,seed=case
    start=time.monotonic()
    d=out/sid; d.mkdir()
    save(d/'prompt.txt',prompt(group))
    if args.prepare_only:
        return
    cmd=['python',str(args.offline_wrapper.resolve()),str(args.cli.resolve()),'-m',str(args.model.resolve()),'-c','8192','-t','4','-n','2200','-s',str(seed),'--temp','0.35','-no-cnv','--no-context-shift','--no-display-prompt','--simple-io','-f',str(d/'prompt.txt')]
    env={k:os.environ[k] for k in ('PATH','LANG') if k in os.environ}
    with (d/'raw.txt').open('w') as stdout,(d/'stderr.txt').open('w') as stderr:
        try: rc=subprocess.run(cmd,env=env,stdout=stdout,stderr=stderr,timeout=150).returncode
        except subprocess.TimeoutExpired: rc=124
    save(d/'execution.json',json.dumps({'exit':rc,'elapsed_seconds':round(time.monotonic()-start,2)},indent=2)+'\n')
    print(sid,rc,round(time.monotonic()-start,2),flush=True)

with ThreadPoolExecutor(max_workers=2) as pool:
    for i in range(0,len(plan),2):
        list(pool.map(run,plan[i:i+2]))
