#!/usr/bin/env python3
"""Poll NightShiftFilesBot updates, print only NEW messages (dedup by update_id).

State: watch-state.json next to this script (last seen update_id).
Usage: python3 watch-telegram.py
Prints one JSON line per new message update, or nothing when there is none.
"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STATE = os.path.join(HERE, 'watch-state.json')
HELPER = os.path.expanduser('~/workspace/custom-connectors/custom.telegram/bin/telegram.py')

def load_state():
    try:
        return json.load(open(STATE)).get('last_update_id', 0)
    except Exception:
        return 0

def save_state(last):
    json.dump({'last_update_id': last}, open(STATE, 'w'))

def main():
    out = subprocess.run([sys.executable, HELPER, 'getUpdates'],
                         capture_output=True, text=True, timeout=60)
    try:
        data = json.loads(out.stdout)
    except Exception:
        print('WATCH-ERROR: could not parse getUpdates output', file=sys.stderr)
        print(out.stdout[-500:], file=sys.stderr)
        return 1
    if not data.get('ok'):
        print('WATCH-ERROR:', json.dumps(data)[:300], file=sys.stderr)
        return 1
    last = load_state()
    new = [u for u in data.get('result', []) if u.get('update_id', 0) > last]
    if new:
        save_state(max(u['update_id'] for u in new))
    for u in new:
        msg = u.get('message') or u.get('my_chat_member') or {}
        chat = msg.get('chat', {})
        frm = msg.get('from', {})
        print(json.dumps({
            'update_id': u['update_id'],
            'chat_type': chat.get('type'),
            'chat_title': chat.get('title'),
            'chat_id': chat.get('id'),
            'from': frm.get('username'),
            'from_id': frm.get('id'),
            'text': msg.get('text', ''),
            'kind': 'member_event' if 'my_chat_member' in u else 'message',
        }, ensure_ascii=False))
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
