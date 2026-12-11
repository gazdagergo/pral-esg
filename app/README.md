# ESG assistant (our software)

The product we build lives here. It reads a company folder (see `../hackathon/MKIK_ESG_versenyzoi_csomag/mintacegek/`), asks the owner for missing information and writes an `MKIK-ESG-2026` output file.

Validate output with:

```
python3 ../hackathon/MKIK_ESG_versenyzoi_csomag/kimeneti_formatum/ellenorzo.py output.json \
  ../hackathon/MKIK_ESG_versenyzoi_csomag/fejlesztesi_referencia/01_Kovaszos_Kenyer_Kft_referencia.json
```
