import { useState } from 'react';

interface MeasurementResult {
  id: number;
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
}

const MeasurementResults = () => {
  const [results, setResults] = useState<MeasurementResult[]>([
    {
      id: 1,
      name: 'Hőmérséklet',
      value: 23.5,
      unit: '°C',
      timestamp: new Date('2023-05-15T10:30:00')
    },
    {
      id: 2,
      name: 'Nyomás',
      value: 1013.25,
      unit: 'hPa',
      timestamp: new Date('2023-05-15T10:30:00')
    },
    {
      id: 3,
      name: 'Páratartalom',
      value: 45.2,
      unit: '%',
      timestamp: new Date('2023-05-15T10:30:00')
    }
  ]);

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-md mt-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Mérési Eredmények</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {results.map((result) => (
          <div 
            key={result.id} 
            className="border border-gray-200 rounded-lg p-4 hover:shadow-lg transition-shadow duration-300"
          >
            <h3 className="text-lg font-semibold text-gray-800">{result.name}</h3>
            <p className="text-3xl font-bold text-blue-600 mt-2">
              {result.value} {result.unit}
            </p>
            <p className="text-sm text-gray-500 mt-2">
              {result.timestamp.toLocaleString('hu-HU')}
            </p>
          </div>
        ))}
      </div>
      
      <div className="mt-8">
        <button 
          onClick={() => {
            // Példa művelet: új eredmény hozzáadása
            const newResult: MeasurementResult = {
              id: results.length + 1,
              name: 'Új Mérés',
              value: Math.random() * 100,
              unit: 'egység',
              timestamp: new Date()
            };
            setResults([...results, newResult]);
          }}
          className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded transition-colors duration-300"
        >
          Új Mérés Hozzáadása
        </button>
      </div>
    </div>
  );
};

export default MeasurementResults;