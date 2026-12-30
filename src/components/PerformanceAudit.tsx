import { useState, useEffect } from 'react';

const PerformanceAudit = () => {
  const [loadTime, setLoadTime] = useState<number | null>(null);
  const [isMeasuring, setIsMeasuring] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Mérés indítása
  useEffect(() => {
    if (typeof window !== 'undefined' && 'performance' in window) {
      try {
        // Várakozás a betöltésre
        const handleLoad = () => {
          try {
            // Navigation Timing API használata
            const navigationEntries = performance.getEntriesByType('navigation');
            
            if (navigationEntries.length > 0) {
              const navEntry = navigationEntries[0];
              console.log('Navigation Entry:', navEntry);
              
              let calculatedLoadTime: number | null = null;
              
              // A valódi betöltési időt a domComplete és fetchStart közötti különbség adja
              if ('domComplete' in navEntry && 'fetchStart' in navEntry) {
                const domComplete = (navEntry as PerformanceNavigationTiming).domComplete;
                const fetchStart = (navEntry as PerformanceNavigationTiming).fetchStart;
                
                // Ellenőrizzük, hogy érvényes értékeket kapunk-e
                if (domComplete !== 0 && fetchStart !== 0 && fetchStart < domComplete) {
                  calculatedLoadTime = Math.round(domComplete - fetchStart);
                }
              }
              
              // Ha nem sikerült a fenti módszer, próbáljuk meg a loadEventEnd és fetchStart közötti időt
              if (calculatedLoadTime === null && 'loadEventEnd' in navEntry && 'fetchStart' in navEntry) {
                const loadEventEnd = (navEntry as PerformanceNavigationTiming).loadEventEnd;
                const fetchStart = (navEntry as PerformanceNavigationTiming).fetchStart;
                
                if (loadEventEnd !== 0 && fetchStart !== 0 && fetchStart < loadEventEnd) {
                  calculatedLoadTime = Math.round(loadEventEnd - fetchStart);
                }
              }
              
              // Ha semmi nem sikerült, használjuk a performance.now() értéket
              if (calculatedLoadTime === null) {
                const now = performance.now();
                calculatedLoadTime = Math.round(now);
              }
              
              setLoadTime(calculatedLoadTime);
            } else {
              // Ha nincs navigation entry, használjuk a performance.now() értéket
              const now = performance.now();
              setLoadTime(Math.round(now));
            }
            
            setIsMeasuring(false);
          } catch (err) {
            console.error('Mérési hiba:', err);
            setError('Hiba történt a mérés során');
            setIsMeasuring(false);
          }
        };

        if (document.readyState === 'complete') {
          handleLoad();
        } else {
          window.addEventListener('load', handleLoad);
        }

        return () => {
          window.removeEventListener('load', handleLoad);
        };
      } catch (err) {
        console.error('Mérési hiba:', err);
        setError('Hiba történt a mérés során');
        setIsMeasuring(false);
      }
    } else {
      setError('A Performance API nem elérhető ebben a böngészőben');
      setIsMeasuring(false);
    }
  }, []);

  const restartMeasurement = () => {
    setIsMeasuring(true);
    setLoadTime(null);
    setError(null);
    
    // Az újraindítás után újra kell indítani a mérést
    setTimeout(() => {
      if (typeof window !== 'undefined' && 'performance' in window) {
        try {
          const navigationEntries = performance.getEntriesByType('navigation');
          
          if (navigationEntries.length > 0) {
            const navEntry = navigationEntries[0];
            console.log('Navigation Entry újra:', navEntry);
            
            let calculatedLoadTime: number | null = null;
            
            // A valódi betöltési időt a domComplete és fetchStart közötti különbség adja
            if ('domComplete' in navEntry && 'fetchStart' in navEntry) {
              const domComplete = (navEntry as PerformanceNavigationTiming).domComplete;
              const fetchStart = (navEntry as PerformanceNavigationTiming).fetchStart;
              
              if (domComplete !== 0 && fetchStart !== 0 && fetchStart < domComplete) {
                calculatedLoadTime = Math.round(domComplete - fetchStart);
              }
            }
            
            // Ha nem sikerült a fenti módszer, próbáljuk meg a loadEventEnd és fetchStart közötti időt
            if (calculatedLoadTime === null && 'loadEventEnd' in navEntry && 'fetchStart' in navEntry) {
              const loadEventEnd = (navEntry as PerformanceNavigationTiming).loadEventEnd;
              const fetchStart = (navEntry as PerformanceNavigationTiming).fetchStart;
              
              if (loadEventEnd !== 0 && fetchStart !== 0 && fetchStart < loadEventEnd) {
                calculatedLoadTime = Math.round(loadEventEnd - fetchStart);
              }
            }
            
            // Ha semmi nem sikerült, használjuk a performance.now() értéket
            if (calculatedLoadTime === null) {
              const now = performance.now();
              calculatedLoadTime = Math.round(now);
            }
            
            setLoadTime(calculatedLoadTime);
          } else {
            const now = performance.now();
            setLoadTime(Math.round(now));
          }
          
          setIsMeasuring(false);
        } catch (err) {
          console.error('Mérési hiba újraindításnál:', err);
          setError('Hiba történt az újraindítás során');
          setIsMeasuring(false);
        }
      }
    }, 100);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 bg-white rounded-lg shadow-md mt-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Weboldal Betöltési Sebesség Audit</h2>
      
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}
      
      {isMeasuring ? (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
          <p className="text-gray-600">Mérés folyamatban...</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <div className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow duration-300 bg-gradient-to-br from-blue-50 to-indigo-50">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Betöltési Idő</h3>
              <p className="text-3xl font-bold text-blue-600 mt-2">
                {loadTime !== null ? `${loadTime} ms` : 'N/A'}
              </p>
              <p className="text-sm text-gray-600 mt-2">Teljes oldal betöltési idő</p>
            </div>
            
            <div className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow duration-300 bg-gradient-to-br from-green-50 to-emerald-50">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Ajánlott</h3>
              <p className="text-3xl font-bold text-green-600 mt-2">
                {loadTime !== null && loadTime > 0 ? (
                  loadTime < 2000 ? 'Jó' : 
                  loadTime < 4000 ? 'Elfogadható' : 'Lassú'
                ) : 'N/A'}
              </p>
              <p className="text-sm text-gray-600 mt-2">Betöltési idő értékelése</p>
            </div>
            
            <div className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow duration-300 bg-gradient-to-br from-yellow-50 to-amber-50">
              <h3 className="text-lg font-semibold text-gray-800 mb-2">Tipp</h3>
              <p className="text-sm text-gray-600 mt-2">
                {loadTime !== null && loadTime > 4000 
                  ? 'A lassú betöltés javítása érdekében optimalizálja az oldal forrásait.' 
                  : loadTime !== null && loadTime > 2000 
                    ? 'Az oldal optimalizálása javíthatja a betöltési időt.' 
                    : 'Jó betöltési időt ért el!'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={restartMeasurement}
              disabled={isMeasuring}
              className={`font-bold py-2 px-6 rounded transition-colors duration-300 ${
                isMeasuring 
                  ? 'bg-gray-400 cursor-not-allowed' 
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              {isMeasuring ? 'Mérés folyamatban...' : 'Mérés Újraindítása'}
            </button>
            
            <button 
              onClick={() => {
                console.log('Mérési adatok:', { loadTime });
                alert('Mérési adatok kiírva a konzolra!');
              }}
              className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded transition-colors duration-300"
            >
              Mérési Adatok Kiírása
            </button>
          </div>
        </>
      )}

      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-800 mb-2">Mérési Információk</h3>
        <p className="text-sm text-gray-600">
          A mérés során a következő adatokat gyűjtjük:
        </p>
        <ul className="list-disc list-inside mt-2 text-sm text-gray-600 space-y-1">
          <li>Betöltési idő (Load Time)</li>
          <li>Az oldal betöltésének minősége</li>
          <li>Javasolt optimalizációk</li>
        </ul>
      </div>
    </div>
  );
};

export default PerformanceAudit;