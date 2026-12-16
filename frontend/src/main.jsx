import React from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
function App(){return <main><h1>SW중심대학 지원 관리</h1><p>사업 참여부터 지원금 지급까지</p><p>서버 연결: /api/health</p></main>}
createRoot(document.getElementById('root')).render(<App/>);
