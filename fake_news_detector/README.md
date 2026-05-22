# Fake News Detector

Bu proje, haber metnini **Fake News** veya **Real News** olarak siniflandiran hizli bir NLP prototipidir. Sistem metni temizler, TF-IDF vektorlerine cevirir, Logistic Regression modeli ile tahmin yapar ve sonucu Streamlit arayuzunde gosterir.

## Ozellikler

- Metin alanindan haber girisi
- `.txt` dosyasi yukleme
- Kucuk harfe cevirme, noktalama temizleme ve stopword kaldirma
- TF-IDF + Logistic Regression siniflandirma
- Accuracy, precision, recall ve F1-score metrikleri
- Kaydedilmis model ile gercek zamanli tahmin

## Hizli Kurulum

```powershell
cd fake_news_detector
python -m pip install -r requirements.txt
python src/train.py
python -m streamlit run app.py
```

Arayuz acildiginda Ingilizce bir haber metni yapistirin veya TXT dosyasi yukleyin.

## Veri Seti

Kod veri kaynaklarini su sirayla secer:

1. `data/Fake.csv` ve `data/True.csv` varsa Kaggle Fake and Real News Dataset kullanilir.
2. `data/liar_raw/*.tsv` veya `data/*.tsv` varsa LIAR Dataset binary sinifa donusturulur.
3. Dis veri yoksa `data/demo_news.csv` ile hemen demo modeli egitilir.

Kaggle veri seti icin indirilen `Fake.csv` ve `True.csv` dosyalarini `data/` klasorune koyup `python src/train.py` komutunu tekrar calistirmak yeterlidir.

## Dosya Yapisi

```text
fake_news_detector/
|-- app.py
|-- data/
|   `-- demo_news.csv
|-- models/
|   |-- fake_news_pipeline.joblib
|   `-- metrics.json
|-- src/
|   |-- preprocessing.py
|   |-- predict.py
|   `-- train.py
`-- requirements.txt
```

## Model Yaklasimi

- `NewsPreprocessor` sinifi metni normalize eder.
- `TfidfVectorizer` unigram ve bigram ozellikleri uretir.
- `LogisticRegression` ikili siniflandirma yapar.
- Egitim sonrasi model ve temizleyici `joblib` ile saklanir.

Son metrikler `models/metrics.json` dosyasina yazilir. Bu teslim klasorundeki kaydedilmis LIAR modeli su sonucu uretmistir:

| Metrik | Deger |
| --- | --- |
| Accuracy | 0.6370 |
| Precision | 0.5829 |
| Recall | 0.6360 |
| F1-score | 0.6083 |

Demo veri seti yalnizca arayuzu ve boru hattini gostermek icindir; daha yuksek performans icin Kaggle Fake and Real News Dataset ile yeniden egitim yapilabilir.

## Ekran Goruntusu ve Demo

Teslimden once:

1. Streamlit ana ekran goruntusunu alin.
2. Bir Fake News ve bir Real News tahmin sonucunu goruntuleyin.
3. Isterseniz 1 dakikalik ekran kaydi ile metin girisi ve dosya yuklemeyi gosterin.

## Sinirlar

Model haberin dogrulugunu kesin kanitlamaz. Dil kaliplarini ogrenerek tahmin uretir; kritik haberlerde kaynak dogrulamasi gerekir.
