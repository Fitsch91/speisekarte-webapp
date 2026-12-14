// src/components/PdfPreview.jsx
import React, { useEffect, useState, useRef } from 'react';
import {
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
import { supabase } from '../supabaseClient';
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

const CATEGORY_ORDER = [
  { key: 'menu', title: 'Menü' },
  { key: 'Kalte Vorspeisen', title: 'Kalte Vorspeisen' },
  { key: 'Suppen', title: 'Suppen' },
  { key: 'Warme Vorspeisen', title: 'Warme Vorspeisen' },
  { key: 'Hauptspeisen', title: 'Hauptspeisen' },
  { key: 'Desserts', title: 'Desserts' },
];

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: 'Papyrus',
    position: 'relative',
  },
  welcomeLine: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Papyrus',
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
  },
  separator: {
    textAlign: 'center',
    color: '#999',
    marginVertical: 4,
    fontFamily: 'Papyrus',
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
    fontFamily: 'Papyrus',
  },
  itemPrice: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: 4,
    fontFamily: 'Papyrus',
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
    fontFamily: 'Papyrus',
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

// PDF-Dokument
function MyDoc({ dishes, dailyMenuPrice }) {
  return (
    <Document>
      {CATEGORY_ORDER.map(({ key, title }) => {
        const items =
          key === 'menu'
            ? dishes.filter(d => d.is_daily_menu)
            : dishes.filter(
                d => d.category === key && !d.is_special
              );

        if (!items.length) return null;

        return (
          <Page key={key} style={styles.page}>
            {key === 'menu' && (
              <>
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
                  {title}
                </Text>
              </>
            )}

            {key !== 'menu' && (
              <Text style={styles.title}>
                {title}
              </Text>
            )}

            {key === 'menu' ? (
              <>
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

                    <Text style={styles.separator}>
                      *****
                    </Text>
                  </View>
                ))}

                <Text style={styles.itemPrice}>
                  € {Number(dailyMenuPrice).toFixed(2)}
                </Text>
              </>
            ) : (
              items.map(d => (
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
              ))
            )}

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
                DE: Kann folgende Allergene enthalten: Gluten, Eier, Erdnüsse, Milch, Nüsse,
                Sellerie, Sesam, Soja, Fisch, Krustentiere, Sulfite, Senf
              </Text>

              <Text style={styles.footerText}>
                IT: Può contenere i seguenti allergeni: glutine, uova, arachidi, latte, frutta a
                guscio, sedano, sesamo, soia, pesce, crostacei, solfiti, senape
              </Text>

              <Text style={styles.footerText}>
                EN: May contain the following allergens: gluten, eggs, peanuts, milk, nuts,
                celery, sesame, soy, fish, crustaceans, sulfites, mustard
              </Text>
            </View>
          </Page>
        );
      })}
    </Document>
  );
}

// Mobile PDF-Vorschau
function MobilePdfViewer({ dishes, dailyMenuPrice }) {
  const containerRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');

  useEffect(() => {
    let cancelled = false;
    let objectUrl = null;
    let loadingTask = null;
    let renderTask = null;

    const container = containerRef.current;

    async function renderPdf() {
      try {
        setLoading(true);
        setError('');
        setPdfUrl('');

        if (container) {
          container.innerHTML = '';
        }

        // PDF erzeugen
        const blob = await pdf(
          <MyDoc
            dishes={dishes}
            dailyMenuPrice={dailyMenuPrice}
          />
        ).toBlob();

        if (cancelled) return;

        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);

        const buffer = await blob.arrayBuffer();

        if (cancelled) return;

        // PDF laden
        loadingTask = pdfjsLib.getDocument({
          data: buffer,
          isEvalSupported: false,
        });

        const pdfDocument = await loadingTask.promise;

        if (cancelled) return;

        // Alle PDF-Seiten einzeln darstellen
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

          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');

          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          canvas.style.width = '100%';
          canvas.style.height = 'auto';
          canvas.style.display = 'block';
          canvas.style.marginBottom = '16px';
          canvas.style.backgroundColor = '#ffffff';
          canvas.style.boxShadow =
            '0 2px 8px rgba(0,0,0,0.15)';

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
          console.error('PDF-Vorschau:', err);

          setError(
            'Die PDF-Vorschau konnte nicht geladen werden.'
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

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }

      if (container) {
        container.innerHTML = '';
      }
    };
  }, [dishes, dailyMenuPrice]);

  return (
    <div
      style={{
        width: '100%',
        padding: '10px',
        boxSizing: 'border-box',
        backgroundColor: '#f5f5f5',
        overflow: 'visible',
      }}
    >
      {pdfUrl && (
        <div
          style={{
            textAlign: 'center',
            marginBottom: '15px',
          }}
        >
          <a
            href={pdfUrl}
            download="Speisekarte-Oberraut.pdf"
            style={{
              display: 'inline-block',
              backgroundColor: '#a61920',
              color: '#ffffff',
              padding: '10px 20px',
              borderRadius: '5px',
              textDecoration: 'none',
              fontWeight: 'bold',
            }}
          >
            PDF herunterladen
          </a>
        </div>
      )}

      {loading && (
        <div
          style={{
            textAlign: 'center',
            padding: '20px',
          }}
        >
          Speisekarte wird geladen …
        </div>
      )}

      {error && (
        <div
          style={{
            textAlign: 'center',
            color: '#a61920',
            padding: '20px',
          }}
        >
          {error}
        </div>
      )}

      <div
        ref={containerRef}
        style={{
          width: '100%',
          maxWidth: '900px',
          margin: '0 auto',
        }}
      />
    </div>
  );
}

// Smartphone oder Tablet erkennen
function detectMobile() {
  return (
    window.innerWidth <= 921 ||
    /iPhone|iPad|iPod|Android/i.test(
      navigator.userAgent
    )
  );
}

// Hauptkomponente
export default function PdfPreview() {
  const [dishes, setDishes] = useState(null);
  const [dailyMenuPrice, setDailyMenuPrice] =
    useState('');

  const [isMobile, setIsMobile] = useState(
    detectMobile
  );

  const [loadError, setLoadError] = useState('');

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

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        const [dishesResult, configResult] =
          await Promise.all([
            supabase.from('dishes').select('*'),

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
    return <div>Lädt Vorschau …</div>;
  }

  // Smartphone und Tablet
  if (isMobile) {
    return (
      <MobilePdfViewer
        dishes={dishes}
        dailyMenuPrice={dailyMenuPrice}
      />
    );
  }

  // Desktop: bisherige PDF-Vorschau
  return (
    <div className="pdf-viewer-container">
      <PDFViewer className="pdf-viewer">
        <MyDoc
          dishes={dishes}
          dailyMenuPrice={dailyMenuPrice}
        />
      </PDFViewer>
    </div>
  );
}
