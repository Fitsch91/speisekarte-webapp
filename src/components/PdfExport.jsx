// src/components/PdfExport.jsx

import React, {
  useState,
  useEffect,
  useRef,
} from 'react';

import { supabase } from '../supabaseClient';

import {
  PDFDownloadLink,
  PDFViewer,
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  pdf,
} from '@react-pdf/renderer';

import * as pdfjsLib from 'pdfjs-dist';
import { Link } from 'react-router-dom';
import './Pdf.css';

// PDF.js Worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.js',
  import.meta.url
).toString();

// Fonts registrieren
Font.register({
  family: 'Papyrus',
  src: `${window.location.origin}/fonts/Papyrus.ttf`,
});

Font.register({
  family: 'Papyrus-Bold',
  src: `${window.location.origin}/fonts/PapyrusB.ttf`,
});

// Kategorien-Reihenfolge
const CATEGORY_ORDER = [
  'Kalte Vorspeisen',
  'Suppen',
  'Warme Vorspeisen',
  'Hauptspeisen',
  'Desserts',
];

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Papyrus',
    position: 'relative',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeLine: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 4,
  },
  spacer: {
    marginBottom: 8,
  },
  titleMenu: {
    fontSize: 28,
    textAlign: 'center',
    fontFamily: 'Papyrus-Bold',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: 'Papyrus-Bold',
  },
  itemContainer: {
    marginBottom: 12,
    width: '100%',
    alignItems: 'center',
  },
  separator: {
    textAlign: 'center',
    color: '#999',
    marginVertical: 4,
  },
  itemDe: {
    fontSize: 13,
    textAlign: 'center',
    fontFamily: 'Papyrus-Bold',
  },
  itemItEn: {
    fontSize: 11,
    textAlign: 'center',
    color: '#555',
  },
  itemPrice: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 4,
  },
  coverCharge: {
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 12,
  },
  footerContainer: {
    position: 'absolute',
    bottom: 20,
    left: 40,
    right: 40,
  },
  footerColorLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  footerText: {
    fontSize: 8,
    textAlign: 'center',
    lineHeight: 1.2,
  },
});

// Highlight-Funktion
const renderHighlighted = (html, baseStyle) => {
  html = html || '';

  const regex =
    /<span style="color:\s*(#(?:[0-9A-Fa-f]{3}){1,2}|rgb\(\d+,\s*\d+,\s*\d+\))\s*;?">(.*?)<\/span>/g;

  let lastIndex = 0;
  let elements = [];
  let match;

  while ((match = regex.exec(html))) {
    if (match.index > lastIndex) {
      elements.push({
        text: html.slice(lastIndex, match.index),
        color: '#000',
      });
    }

    elements.push({
      text: match[2],
      color: match[1],
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < html.length) {
    elements.push({
      text: html.slice(lastIndex),
      color: '#000',
    });
  }

  return (
    <Text style={baseStyle}>
      {elements.map((el, i) => (
        <Text key={i} style={{ color: el.color }}>
          {el.text}
        </Text>
      ))}
    </Text>
  );
};

// Gemeinsame Fußzeile
function PdfFooter() {
  return (
    <View style={styles.footerContainer}>
      <View style={styles.footerColorLine}>
        <View
          style={{
            ...styles.colorDot,
            backgroundColor: '#27ae60',
          }}
        />

        <Text style={styles.footerText}>
          Produkt vom Hof / Prodotto della fattoria / Farm product
        </Text>
      </View>

      <View style={styles.footerColorLine}>
        <View
          style={{
            ...styles.colorDot,
            backgroundColor: '#a04000',
          }}
        />

        <Text style={styles.footerText}>
          Produkt aus der Region / Prodotto regionale / Regional product
        </Text>
      </View>

      <Text style={styles.footerText}>
        DE: Kann folgende Allergene enthalten: Gluten, Eier, Erdnüsse, Milch,
        Nüsse, Sellerie, Sesam, Soja, Fisch, Krustentiere, Sulfite, Senf
      </Text>

      <Text style={styles.footerText}>
        IT: Può contenere i seguenti allergeni: glutine, uova, arachidi, latte,
        frutta a guscio, sedano, sesamo, soia, pesce, crostacei, solfiti, senape
      </Text>

      <Text style={styles.footerText}>
        EN: May contain the following allergens: gluten, eggs, peanuts, milk,
        nuts, celery, sesame, soy, fish, crustaceans, sulfites, mustard
      </Text>
    </View>
  );
}

// PDF-Dokument
function MyDoc({ dishes, dailyMenuPrice }) {
  const dailyItems = CATEGORY_ORDER.flatMap(cat =>
    dishes.filter(
      d => d.category === cat && d.is_daily_menu
    )
  );

  return (
    <Document>

      {/* Erste Seite: Tagesmenü */}

      <Page key="daily" style={styles.page}>
        <View style={styles.contentContainer}>

          <Text style={styles.welcomeLine}>
            Herzlich willkommen im Gasthaus Oberraut
          </Text>

          <Text style={styles.welcomeLine}>
            Benvenuti nel nostro albergo
          </Text>

          <Text style={styles.welcomeLine}>
            Welcome to our restaurant
          </Text>

          <View style={styles.spacer} />

          <Text style={styles.titleMenu}>
            Menü
          </Text>

          {dailyItems.map((d, i) => (
            <View
              key={d.id}
              style={styles.itemContainer}
            >
              {renderHighlighted(
                d.name_de,
                styles.itemDe
              )}

              {renderHighlighted(
                d.name_it,
                styles.itemItEn
              )}

              {renderHighlighted(
                d.name_en,
                styles.itemItEn
              )}

              {i < dailyItems.length - 1 && (
                <Text style={styles.separator}>
                  *****
                </Text>
              )}
            </View>
          ))}

          <Text style={styles.itemPrice}>
            € {Number(dailyMenuPrice).toFixed(2)}
          </Text>

        </View>

        <PdfFooter />
      </Page>

      {/* Weitere Seiten: Speisekarte */}

      {CATEGORY_ORDER.map(cat => {
        const items = dishes.filter(
          d => d.category === cat && d.is_on_menu
        );

        if (!items.length) return null;

        return (
          <Page key={cat} style={styles.page}>

            <View style={styles.contentContainer}>

              <Text style={styles.title}>
                {cat}
              </Text>

              {items.map(d => (
                <View
                  key={d.id}
                  style={styles.itemContainer}
                >
                  {renderHighlighted(
                    d.name_de,
                    styles.itemDe
                  )}

                  {renderHighlighted(
                    d.name_it,
                    styles.itemItEn
                  )}

                  {renderHighlighted(
                    d.name_en,
                    styles.itemItEn
                  )}

                  <Text style={styles.itemPrice}>
                    € {Number(d.price).toFixed(2)}
                  </Text>
                </View>
              ))}

              {cat === 'Desserts' && (
                <Text style={styles.coverCharge}>
                  Gedeck und Brot € 2,00- pro Person — Coperto e pane € 2,00 a persona — Cover charge and bread € 2.00 per person
                </Text>
              )}

            </View>

            <PdfFooter />

          </Page>
        );
      })}

    </Document>
  );
}

// Smartphone und Tablet erkennen
function detectMobile() {
  return (
    window.innerWidth <= 921 ||
    /iPhone|iPad|iPod|Android/i.test(
      navigator.userAgent
    ) ||
    (
      navigator.platform === 'MacIntel' &&
      navigator.maxTouchPoints > 1
    )
  );
}

// Mobile PDF-Vorschau
function MobilePdfViewer({
  dishes,
  dailyMenuPrice,
}) {
  const containerRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageCount, setPageCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let loadingTask = null;
    let renderTask = null;

    const container = containerRef.current;

    async function renderPdf() {
      try {
        setLoading(true);
        setError('');
        setPageCount(0);

        if (container) {
          container.innerHTML = '';
        }

        // Originales PDF erzeugen
        const blob = await pdf(
          <MyDoc
            dishes={dishes}
            dailyMenuPrice={dailyMenuPrice}
          />
        ).toBlob();

        if (cancelled) return;

        const buffer = await blob.arrayBuffer();

        if (cancelled) return;

        // PDF.js laden
        loadingTask = pdfjsLib.getDocument({
          data: buffer,
          isEvalSupported: false,
        });

        const pdfDocument = await loadingTask.promise;

        if (cancelled) return;

        setPageCount(pdfDocument.numPages);

        // Alle Seiten einzeln darstellen
        for (
          let pageNumber = 1;
          pageNumber <= pdfDocument.numPages;
          pageNumber++
        ) {
          if (cancelled) return;

          const page = await pdfDocument.getPage(
            pageNumber
          );

          if (cancelled) return;

          const viewport = page.getViewport({
            scale: 1.8,
          });

          const canvas = document.createElement(
            'canvas'
          );

          const context = canvas.getContext('2d');

          if (!context) {
            throw new Error(
              'Canvas konnte nicht erstellt werden.'
            );
          }

          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          canvas.setAttribute(
            'aria-label',
            `PDF-Seite ${pageNumber}`
          );

          renderTask = page.render({
            canvasContext: context,
            viewport: viewport,
          });

          await renderTask.promise;

          renderTask = null;

          if (cancelled) return;

          if (container) {
            container.appendChild(canvas);
          }

          page.cleanup();
        }

        if (!cancelled) {
          setLoading(false);
        }

      } catch (err) {
        if (!cancelled) {
          console.error(
            'Fehler bei der mobilen PDF-Vorschau:',
            err
          );

          setError(
            'Die Vorschau konnte nicht geladen werden. Bitte verwende den Button Herunterladen.'
          );

          setLoading(false);
        }
      }
    }

    renderPdf();

    return () => {
      cancelled = true;

      if (renderTask) {
        renderTask.cancel();
      }

      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }

      if (container) {
        container.innerHTML = '';
      }
    };

  }, [dishes, dailyMenuPrice]);

  return (
    <div className="pdf-mobile-container">

      {loading && (
        <div className="pdf-mobile-status">
          Speisekarte wird geladen …
        </div>
      )}

      {error && (
        <div className="pdf-mobile-error">
          {error}
        </div>
      )}

      {!loading && !error && pageCount > 0 && (
        <div className="pdf-mobile-status">
          {pageCount} PDF-Seiten
        </div>
      )}

      <div
        ref={containerRef}
        className="pdf-mobile-pages"
      />

    </div>
  );
}

// Hauptkomponente
export default function PdfExport() {
  const [dishes, setDishes] = useState(null);

  const [dailyMenuPrice, setDailyMenuPrice] =
    useState('');

  const [isMobile, setIsMobile] = useState(
    detectMobile
  );

  const [loadError, setLoadError] = useState('');

  // Bildschirmgröße überwachen
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(detectMobile());
    };

    window.addEventListener(
      'resize',
      handleResize
    );

    return () => {
      window.removeEventListener(
        'resize',
        handleResize
      );
    };
  }, []);

  // Daten aus Supabase laden
  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [dishesResult, configResult] =
          await Promise.all([
            supabase
              .from('dishes')
              .select('*'),

            supabase
              .from('app_config')
              .select('value')
              .eq('key', 'daily_menu_price')
              .single(),
          ]);

        if (cancelled) return;

        if (dishesResult.error) {
          throw dishesResult.error;
        }

        setDailyMenuPrice(
          configResult.data?.value ?? ''
        );

        setDishes(dishesResult.data || []);

      } catch (err) {
        if (!cancelled) {
          console.error(err);

          setLoadError(
            'Die Speisekarte konnte nicht geladen werden.'
          );
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loadError) {
    return <div>{loadError}</div>;
  }

  if (!dishes) {
    return <div>Lädt PDF …</div>;
  }

  return (
    <div className="pdf-export">

      {/* Bestehende Buttons */}

      <div className="pdf-buttons">

        <Link to="/">
          <button className="btn btn-back">
            ← Zurück
          </button>
        </Link>

        <PDFDownloadLink
          document={
            <MyDoc
              dishes={dishes}
              dailyMenuPrice={dailyMenuPrice}
            />
          }
          fileName="speisekarte.pdf"
        >
          {({ loading }) => (
            <button
              className="btn btn-download"
              disabled={loading}
            >
              {loading
                ? 'Erstelle PDF …'
                : 'Herunterladen'}
            </button>
          )}
        </PDFDownloadLink>

      </div>

      {/* Mobile oder Desktop-Vorschau */}

      {isMobile ? (

        <MobilePdfViewer
          dishes={dishes}
          dailyMenuPrice={dailyMenuPrice}
        />

      ) : (

        <div className="pdf-viewer-container">
          <PDFViewer className="pdf-viewer">
            <MyDoc
              dishes={dishes}
              dailyMenuPrice={dailyMenuPrice}
            />
          </PDFViewer>
        </div>

      )}

    </div>
  );
}
