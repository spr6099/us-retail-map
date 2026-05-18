const fs = require('fs');

const generateData = () => {
    const states = [
        { name: 'California', lat: [32, 41], lng: [-124, -114] },
        { name: 'Texas', lat: [26, 36], lng: [-106, -93] },
        { name: 'New York', lat: [40, 45], lng: [-79, -71] },
        { name: 'Florida', lat: [25, 31], lng: [-87, -80] },
        { name: 'Illinois', lat: [37, 42], lng: [-91, -87] }
    ];

    const brands = ['A', 'B', 'C', 'S', 'T', 'M', 'W'];
    const statuses = ['Active', 'Active', 'Active', 'Closed', 'Planned'];

    const out = fs.createWriteStream('data.csv');
    out.write('id,brand_initial,latitude,longitude,state,city,status\n');

    let id = 1;
    for (let i = 0; i < 20000; i++) { // Generate 20,000 mock stores
        const state = states[Math.floor(Math.random() * states.length)];
        const lat = Math.random() * (state.lat[1] - state.lat[0]) + state.lat[0];
        const lng = Math.random() * (state.lng[1] - state.lng[0]) + state.lng[0];
        const brand = brands[Math.floor(Math.random() * brands.length)];
        const status = statuses[Math.floor(Math.random() * statuses.length)];
        
        out.write(`${id},${brand},${lat.toFixed(6)},${lng.toFixed(6)},${state.name},MockCity,${status}\n`);
        id++;
    }
    out.end();
    console.log('data.csv generated with 20000 points.');
};

generateData();
