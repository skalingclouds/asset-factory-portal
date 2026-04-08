from openpyxl import load_workbook
wb = load_workbook('/home/user/workspace/naitive_widgetos_builder_archetypes.xlsx', data_only=False)
print('Sheets:', wb.sheetnames)
for name in wb.sheetnames:
    ws = wb[name]
    print(f'-- {name} | rows={ws.max_row} cols={ws.max_column} tables={list(ws.tables.keys())}')
    for row in ws.iter_rows(min_row=1, max_row=min(ws.max_row, 8), values_only=True):
        print(row)
