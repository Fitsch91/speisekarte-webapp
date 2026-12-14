// src/App.jsx
import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import NavBar from './components/NavBar';
import Login from './components/Login';
import DishList from './components/DishList';
import EntryForm from './components/EntryForm';
import EditForm from './components/EditForm';
import PdfExport from './components/PdfExport';
import PdfPreview from './components/PdfPreview';
import SpecialPreview from './components/SpecialPreview';
import PublicMenu from './components/PublicMenu';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } =
      supabase.auth.onAuthStateChange((_, s) => {
        setSession(s);
        setLoading(false);
      });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <div>Lädt …</div>;
  }

  // Nicht angemeldete Benutzer
  if (!session) {
    return (
      <Routes>

        {/* Öffentliche HTML-Speisekarte */}
        <Route
          path="/menu"
          element={<PublicMenu />}
        />

        {/* Neue öffentliche PDF-Speisekarte */}
        <Route
          path="/speisekarte"
          element={<PdfExport publicMode={true} />}
        />

        {/* Login */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* Alle anderen Bereiche bleiben geschützt */}
        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>
    );
  }

  // Angemeldete Benutzer
  return (
    <Routes>

      {/* Öffentliche HTML-Speisekarte */}
      <Route
        path="/menu"
        element={<PublicMenu />}
      />

      {/* Öffentliche PDF-Speisekarte ohne Admin-Menü */}
      <Route
        path="/speisekarte"
        element={<PdfExport publicMode={true} />}
      />

      {/* Geschützter Administrator-Bereich */}
      <Route
        path="*"
        element={
          <>
            <NavBar />

            <div className="app-container">
              <Routes>

                <Route
                  path="/"
                  element={<DishList />}
                />

                <Route
                  path="/entry"
                  element={<EntryForm />}
                />

                <Route
                  path="/edit/:dishId"
                  element={<EditForm />}
                />

                <Route
                  path="/export"
                  element={<PdfExport />}
                />

                <Route
                  path="/preview"
                  element={<PdfPreview />}
                />

                <Route
                  path="/preview-special"
                  element={<SpecialPreview />}
                />

              </Routes>
            </div>
          </>
        }
      />

    </Routes>
  );
}
