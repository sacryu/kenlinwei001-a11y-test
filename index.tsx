
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const container = document.getElementById('root');

if (container) {
    try {
        const root = createRoot(container);
        root.render(<App />);
    } catch (e) {
        console.error("React Mount Error:", e);
        container.innerHTML = `
            <div style="display:flex; height:100%; align-items:center; justify-content:center; flex-direction:column; color:#ef4444; font-family:sans-serif;">
                <h2>Application Error</h2>
                <p>Failed to mount React application.</p>
                <pre style="background:#f1f5f9; padding:1rem; border-radius:0.5rem; margin-top:1rem; overflow:auto; max-width:90%;">${e instanceof Error ? e.message : String(e)}</pre>
            </div>
        `;
    }
} else {
    console.error("Root element not found");
}
