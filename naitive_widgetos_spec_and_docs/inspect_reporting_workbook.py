from openpyxl import load_workbook
from pathlib import Path
path = Path('/home/user/workspace/naitive_widgetos_reporting_reference.xlsx')
wb = load_workbook(path)
print({'sheets': wb.sheetnames, 'tables': {ws.title: list(ws.tables.keys()) for ws in wb.worksheets}})
