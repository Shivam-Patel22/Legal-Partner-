const https = require('https');

function check() {
  https.get('https://legal-partner-frontend.vercel.app/admin', (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      console.log('Status:', res.statusCode);
      const scripts = [...data.matchAll(/src="([^"]+app\/admin[^"]*)"/g)].map(m => m[1]);
      console.log('Admin scripts:', scripts);
      if (scripts.length > 0) {
        https.get('https://legal-partner-frontend.vercel.app' + scripts[0], (sRes) => {
          let sData = '';
          sRes.on('data', chunk => sData += chunk);
          sRes.on('end', () => {
            const hasForwarder = sData.includes('i597y574o');
            const hasDynamicOrigin = sData.includes('destination=');
            console.log('Has preview forwarder in bundle:', hasForwarder);
            console.log('Has dynamic origin in bundle:', hasDynamicOrigin);
          });
        });
      }
    });
  });
}

check();
