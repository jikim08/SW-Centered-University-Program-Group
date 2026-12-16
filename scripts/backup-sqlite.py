#!/usr/bin/env python3
"""SQLite online backup. Includes BLOB evidence and signature images."""
import argparse
import sqlite3
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('source', type=Path)
parser.add_argument('destination', type=Path)
args = parser.parse_args()
if not args.source.is_file():
    parser.error('원본 SQLite 파일이 없습니다.')
if args.source.resolve() == args.destination.resolve() or args.destination.exists():
    parser.error('새로운 백업 파일 경로를 지정하세요. 기존 파일을 덮어쓰지 않습니다.')
args.destination.parent.mkdir(parents=True, exist_ok=True)
with sqlite3.connect(f'{args.source.resolve().as_uri()}?mode=ro', uri=True) as source:
    with sqlite3.connect(args.destination) as destination:
        source.backup(destination)
        result = destination.execute('PRAGMA integrity_check').fetchone()[0]
        if result != 'ok':
            raise RuntimeError(result)
print(f'백업 완료: {args.destination}')
