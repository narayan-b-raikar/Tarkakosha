#!/bin/bash
set -euo pipefail
ID="mwFl_siddhanta-muktavali-with-anvayartha-dipika-of-vanshidhara-sharma-bhavnagar-1917-jethalal-sharma"
BASE="Siddhanta%20Muktavali%20with%20Anvayartha%20Dipika%20of%20Vanshidhara%20Sharma%20Bhavnagar%201917%20-%20Jethalal%20Sharma"
mkdir -p work out/tsv400 out/tsv300 out/img out/ia
cd work
curl -sSL --retry 5 -o book.pdf "https://archive.org/download/$ID/$BASE.pdf"
curl -sSL --retry 5 -o ia_djvu.txt "https://archive.org/download/$ID/${BASE}_djvu.txt" || true
curl -sSL --retry 5 -o ia_hocr.html "https://archive.org/download/$ID/${BASE}_hocr.html" || true
ls -la
pdfinfo book.pdf | tee ../out/pdfinfo.txt
N=$(pdfinfo book.pdf | awk '/^Pages:/{print $2}')
seq 1 $N | xargs -P 4 -I{} bash -c '
  p=$(printf "%03d" {})
  pdftoppm -f {} -l {} -r 400 -gray -png book.pdf pg400_$p
  f=$(ls pg400_$p*.png | head -1)
  tesseract "$f" ../out/tsv400/$p -l san --psm 6 tsv >/dev/null 2>&1
  tesseract "$f" ../out/tsv400/$p -l san --psm 6 >/dev/null 2>&1
  convert "$f" -resize 37.5% -quality 55 ../out/img/$p.jpg
  pdftoppm -f {} -l {} -r 300 -gray -png book.pdf pg300_$p
  g=$(ls pg300_$p*.png | head -1)
  tesseract "$g" ../out/tsv300/$p -l san --psm 4 >/dev/null 2>&1
  rm -f "$f" "$g"
'
cp ia_djvu.txt ../out/ia/ 2>/dev/null || true
gzip -c ia_hocr.html > ../out/ia/ia_hocr.html.gz 2>/dev/null || true
