"""Every app method the page calls exists in the app's bridge (LauncherBridge.kt, with a JavascriptInterface mark) and in the tests'
stand-in for that feature. The page talks to each feature through appBridge (src/game/000-shared.js): <p>Call('name') to ask,
<p>Send('name') to tell, and the feature's probe method (the first argument of appBridge) to know an app has it."""
import pathlib, re
from sc import check, done
R = pathlib.Path(__file__).resolve().parent.parent
js = ''.join(f.read_text() for f in sorted((R / 'src/game').glob('*.js')))
kt = (R / 'app/src/main/java/com/dan/spacecube/LauncherBridge.kt').read_text()
bridged_all = set(re.findall(r"@JavascriptInterface\s+fun (\w+)\(", kt))
probes = set(re.findall(r"appBridge\('(\w+)'", js))

# (what, the prefix of its methods in the page's helpers, the prefix of the method names, its stand-in, the least it must call)
FEATURES = [('calendar', 'cal', 'cal', 'calsource.js', 6), ('battery test', 'bat', 'bat', 'batsource.js', 4),
            ('message', 'msg', 'msg', 'msgsource.js', 6), ('music', 'mus', 'mus', 'mussource.js', 8),
            ('weather', 'wx', 'wx', 'wxsource.js', 3)]
for what, helper, prefix, stand_in, least in FEATURES:
    used = set(re.findall(rf"\b{helper}(?:Call|Send)\('(\w+)'", js)) | set(re.findall(rf"(?<!window)\.({prefix}[A-Z]\w*)\(", js)) \
           | {p for p in probes if p.startswith(prefix)}
    bridged = {m for m in bridged_all if m.startswith(prefix)}
    fake = set(re.findall(rf"\b({prefix}[A-Z]\w*):", (R / 'tests' / stand_in).read_text()))
    check(f'the page calls {what} methods', len(used) >= least, sorted(used))
    check('every one is in the app bridge', used <= bridged, sorted(used - bridged))
    check('...and in the tests\' stand-in', used <= fake, sorted(used - fake))

check('the reminder JavaScript from a notification carries only numbers and a fixed word',
      'kind !in listOf("30", "10", "0", "day")' in (R / 'app/src/main/java/com/dan/spacecube/Calendars.kt').read_text())
appused = {'appExits', 'pageSource', 'appNote'}
appfake = set(re.findall(r"\b(\w+):", (R / 'tests/exitsource.js').read_text()))
check('the page calls the restart record and the page source', all(re.search(r"\b" + m + r"\b", js) for m in appused))
check('every one is in the app bridge', appused <= bridged_all, sorted(appused - bridged_all))
check('...and in the tests\' stand-in', appused <= appfake, sorted(appused - appfake))
phone = set(re.findall(r"^\s+(\w+): ", (R / 'tests/phonesource.js').read_text().split('window.Launcher = {')[1], re.M))
check('the phone stand-in (tests/phonesource.js) offers only real bridge methods', len(phone) >= 15 and phone <= bridged_all, sorted(phone - bridged_all))
check('every feature probe is a real bridge method', probes <= bridged_all and len(probes) == 6, sorted(probes))
done()
