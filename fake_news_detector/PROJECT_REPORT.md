# Yapay Zeka Destekli Sahte Haber Tespit Sistemi

## 1. Amac

Bu projede kullanicinin girdigi veya TXT dosyasi olarak yukledigi haber metnini analiz eden bir metin siniflandirma sistemi gelistirilmistir. Sistem haber metnindeki kelime dagilimlarini ve kelime birlikteliklerini kullanarak metni `Fake News` veya `Real News` sinifina atar.

## 2. Yontem

Metin verisi once `NewsPreprocessor` sinifi ile on islemden gecirilir. Bu asamada metin kucuk harfe cevrilir, noktalama ve sayisal karakterler temizlenir, fazla bosluklar kaldirilir ve sik kullanilan stopword kelimeleri elenir. Temizlenen metin `TfidfVectorizer` ile sayisal vektor haline getirilir. TF-IDF yaklasimi, bir kelimenin belge icindeki agirligini tum koleksiyondaki yayginligina gore hesaplar.

Siniflandirma modeli olarak Logistic Regression secilmistir. Bu model metin siniflandirma problemlerinde hizli egitim, dusuk kaynak kullanimi ve anlasilir temel performans saglar. Veri seti egitim ve test bolumlerine ayrilir; test bolumu uzerinde accuracy, precision, recall ve F1-score hesaplanir.

## 3. Uygulama

Proje Python ile moduler olarak gelistirilmistir. `src/train.py` veri setini okur, modeli egitir, metrikleri kaydeder ve egitilmis pipeline dosyasini `models/` klasorune yazar. `src/predict.py` kaydedilmis modeli yukleyerek tek metin tahmini yapar. `app.py` dosyasi Streamlit arayuzunu sunar.

Arayuzde kullanici:

1. Haber metnini metin alanina yapistirabilir.
2. Alternatif olarak TXT dosyasi yukleyebilir.
3. `Analiz Et` butonu ile anlik tahmin alabilir.
4. Tahmin etiketini ve guven skorunu gorebilir.

## 4. Veri Seti ve Degerlendirme

Kod, Kaggle Fake and Real News Dataset dosyalari mevcutsa `Fake.csv` ve `True.csv` uzerinden egitim yapar. LIAR Dataset TSV dosyalari mevcutsa cok sinifli etiketleri ikili goreve donusturur. Dis veri yokken arayuzun hemen calismasi icin kucuk bir demo veri seti de bulunur.

Teslimde kullanilan LIAR tabanli son model `10,164` ornekle egitilmistir. Test bolumunde accuracy `0.6370`, precision `0.5829`, recall `0.6360` ve F1-score `0.6083` elde edilmistir. Son metrikler ayrica `models/metrics.json` dosyasindan okunabilir. Accuracy genel dogru tahmin oranini, precision pozitif etiket verildiginde dogrulugu, recall pozitif sinifa ait ornekleri yakalama oranini, F1-score ise precision ve recall dengesini gosterir.

## 5. Sonuc

Proje dogal dil isleme, vektorlestirme, makine ogrenmesi ve web arayuzu adimlarini tek bir calisan prototipte birlestirir. Daha ileri calismalarda daha buyuk veri seti, transformer tabanli BERT modeli, cok dilli veri ve kaynak guvenilirligi ozellikleri eklenebilir.
