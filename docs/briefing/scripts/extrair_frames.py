"""Extrair todos os quadros de um vídeo original sem executar arquivos do ZIP.
Requer Python 3 e ffmpeg/ffprobe no PATH. Uso: python scripts/extrair_frames.py V01 pasta_saida
A saída pode ser grande; não está incluída para não duplicar milhares de quadros.
"""
import argparse,json,pathlib,subprocess
p=argparse.ArgumentParser();p.add_argument('id');p.add_argument('destination');a=p.parse_args()
root=pathlib.Path(__file__).resolve().parents[1]
m=next((x for x in json.loads((root/'referencias/manifest.json').read_text()) if x['id']==a.id),None)
if m is None:p.error('ID inexistente')
source=root/m['file'];dest=pathlib.Path(a.destination).resolve();dest.mkdir(parents=True,exist_ok=True)
subprocess.run(['ffmpeg','-n','-i',str(source),'-vsync','0',str(dest/'frame-%06d.png')],check=True)
subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','json',str(source)],stdout=(dest/'timestamps.json').open('w'),check=True)
print('Quadros e timestamps extraídos em',dest)
