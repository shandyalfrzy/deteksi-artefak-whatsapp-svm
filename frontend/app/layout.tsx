import './globals.css';
import {Shell} from './workspace';
export const metadata = {title:'TracePix — Digital Image Compression Forensics',description:'Analisis jejak pemrosesan citra secara lokal'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="id"><body><Shell>{children}</Shell></body></html>}
