import React, { useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import MapComponent from './components/MapComponent';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string;

function App() {
  const [selectedState, setSelectedState] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  return (
    <div className="h-screen w-screen flex flex-col bg-gray-900 text-white">
      <header className="px-6 py-4 border-b border-gray-800 bg-black/50 backdrop-blur-md z-10 shadow-lg flex justify-between items-center">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
          US Retail Map Insights
        </h1>
        <div className="text-sm text-gray-400">
          Showing data dynamically based on viewport
        </div>
      </header>
      
      <main className="flex-1 relative flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 bg-gray-900 border-r border-gray-800 p-4 flex flex-col gap-6 overflow-y-auto z-10 shadow-xl">
          <h2 className="text-lg font-semibold border-b border-gray-700 pb-2">Filters</h2>
          
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-400">State</label>
            <select 
              value={selectedState} 
              onChange={e => setSelectedState(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded p-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">All States</option>
              <option value="CA">California</option>
              <option value="TX">Texas</option>
              <option value="FL">Florida</option>
              <option value="NY">New York</option>
              <option value="IL">Illinois</option>
              <option value="PA">Pennsylvania</option>
              <option value="OH">Ohio</option>
              <option value="GA">Georgia</option>
              <option value="NC">North Carolina</option>
              <option value="MI">Michigan</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-400">Brand Initial</label>
            <select 
              value={selectedBrand} 
              onChange={e => setSelectedBrand(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded p-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">All Brands</option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
              <option value="M">M</option>
              <option value="S">S</option>
              <option value="T">T</option>
              <option value="W">W</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-400">Status</label>
            <select 
              value={selectedStatus} 
              onChange={e => setSelectedStatus(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded p-2 text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Closed">Closed</option>
              <option value="Planned">Planned</option>
            </select>
          </div>
          
          <button 
            onClick={() => { setSelectedState(''); setSelectedBrand(''); setSelectedStatus(''); }}
            className="mt-4 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-sm font-medium rounded transition-colors"
          >
            Clear Filters
          </button>
        </div>

        {/* Map Area */}
        <div className="flex-1 relative">
          <APIProvider apiKey={API_KEY}>
            <MapComponent 
              filterState={selectedState} 
              filterBrand={selectedBrand} 
              filterStatus={selectedStatus} 
            />
          </APIProvider>
        </div>
      </main>
    </div>
  );
}

export default App;
