import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    const leadsPath = path.join(process.cwd(), '..', 'leads.json');
    
    if (!fs.existsSync(leadsPath)) {
      return NextResponse.json({ 
        meta: { version: 1, updated: new Date().toISOString() },
        leads: [] 
      });
    }
    
    const data = fs.readFileSync(leadsPath, 'utf-8');
    const leads = JSON.parse(data);
    
    return NextResponse.json(leads);
  } catch (error) {
    console.error('Error reading leads:', error);
    return NextResponse.json({ 
      meta: { version: 1, updated: new Date().toISOString() },
      leads: [] 
    }, { status: 500 });
  }
}
