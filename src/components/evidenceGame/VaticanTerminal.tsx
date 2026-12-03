import React, { useState, useRef, useEffect } from 'react';
import { Terminal } from 'lucide-react';
import { soundFx } from '../../services/audioSynth';
import { mcpService } from '../../services/mcpHandshakeService';

interface CommandOutput {
  command?: string;
  response: string;
  type?: 'standard' | 'success' | 'highlight' | 'warning';
}

export const VaticanTerminal: React.FC = () => {
  const [inputVal, setInputVal] = useState('');
  const [inventory, setInventory] = useState<string[]>([
    'Notebook with Illuminati cipher key',
    'Brass archive key #33',
  ]);
  const [history, setHistory] = useState<CommandOutput[]>([
    {
      response: 'THE VATICAN SECRET ARCHIVES (ARCHIVUM SECRETUM APOSTOLICUM)\nROME, ITALY // CLEARANCE LEVEL: OCULTUS\n\nType "help" for permitted commands: look, examine document, take document, inventory, north, decrypt.',
      type: 'highlight',
    },
    {
      command: 'look',
      response: 'You are inside a vaulted marble archive room. High frescoed ceilings arch above shelves of illuminated manuscripts and heavy iron-clasped codices. A central marble reading table holds several unsealed documents and a brass magnifying glass.\n\nVisible Exits: [NORTH] corridor lined with papal bull scrolls, [EAST] locked iron grille.',
      type: 'standard',
    },
  ]);

  const consoleBodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (consoleBodyRef.current) {
      consoleBodyRef.current.scrollTop = consoleBodyRef.current.scrollHeight;
    }
  }, [history]);

  const handleCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = inputVal.trim().toLowerCase();
    if (!cmd) return;

    soundFx.playLaser(440);
    const newHistory: CommandOutput[] = [...history, { command: inputVal, response: '' }];

    switch (cmd) {
      case 'help':
        newHistory[newHistory.length - 1].response = 
          'PERMITTED COMMANDS:\n- look: Inspect the current vault chamber\n- examine document: Read text of the unsealed papal parchment\n- take document: Secure document into your investigation inventory\n- inventory: List items carried in your briefcase\n- north: Advance deeper into the Cartographic Gallery\n- decrypt: Run Nimbus iQ AI cipher extraction on current text\n- clear: Clear terminal buffer';
        break;

      case 'look':
        newHistory[newHistory.length - 1].response = 
          'A quiet chill fills the room. Ancient parchment odors drift from mahogany racks. On the table rests a papal decree dated 1537 bearing the lead bulla seal of Pope Paul III, referencing surveillance of "subversive hermetic fraternities." Above the archway is carved: "VERITAS IN OMNIBUS" (Truth in All Things).';
        break;

      case 'examine document':
      case 'examine':
        newHistory[newHistory.length - 1].response = 
          'CLASSIFICATION: DOCUMENTED\n\n[TRANSCRIPT DECREE #537 / LIBER CXXXIII]\n"To our venerable brothers: Take heed of those architectural guilds who place the compass and square above the cross. Their secret gatherings beneath the full moon conceal oaths that bind no prince and no church. Let all rolls of membership be brought under inquisitorial seal."\n\nStamped with the Cardinal Camerlengo seal.';
        newHistory[newHistory.length - 1].type = 'success';
        break;

      case 'take document':
        if (!inventory.includes('Papal Decree (1537)')) {
          setInventory([...inventory, 'Papal Decree (1537)']);
          newHistory[newHistory.length - 1].response = 
            'Document added to your investigation briefcase!\nClassification logged as: DOCUMENTED.\n+25 Nimbus Investigation Points awarded.';
          newHistory[newHistory.length - 1].type = 'success';
          soundFx.playNimbusPointDing();
          mcpService.addPoints(25, 'Vatican Papal Decree (1537) Secured');
        } else {
          newHistory[newHistory.length - 1].response = 'You have already secured this parchment in your inventory.';
        }
        break;

      case 'inventory':
      case 'inv':
        newHistory[newHistory.length - 1].response = 
          `YOU ARE CARRYING:\n${inventory.map((item, i) => `  [${i + 1}] ${item}`).join('\n')}`;
        break;

      case 'north':
        newHistory[newHistory.length - 1].response = 
          'You step through the marble portico into the Map Gallery (Galleria delle Carte Geografiche). Giant 16th-century Italian wall murals stretch 120 meters. At the far end, an illuminated globe shows pre-Columbian South America with anomalous coastline detail.';
        break;

      case 'decrypt':
      case 'ai':
        newHistory[newHistory.length - 1].response = 
          'NIMBUS iQ AI CIPHER REPORT:\nAnalyzing linguistic frequency... Latin phrasing confirms ecclesiastical panic regarding emerging scientific and humanist networks across Bologna and Padua. Corresponds directly with the 1776 Weishaupt Bavarian directives.';
        newHistory[newHistory.length - 1].type = 'highlight';
        break;

      case 'clear':
        setHistory([]);
        setInputVal('');
        return;

      default:
        newHistory[newHistory.length - 1].response = `Unknown command: "${cmd}". Type "help" for available commands.`;
        newHistory[newHistory.length - 1].type = 'warning';
        break;
    }

    setHistory(newHistory);
    setInputVal('');
  };

  return (
    <div className="bg-[#050B14] border border-cyan-500/30 rounded-2xl overflow-hidden flex flex-col h-[520px] font-mono shadow-2xl">
      {/* Terminal Title Bar */}
      <div className="bg-slate-900/90 px-4 py-2.5 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2 text-cyan-400 text-xs font-bold uppercase tracking-wider">
          <Terminal className="w-4 h-4" />
          <span>Vatican Secret Archives • Text Parser Engine v2.6</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-amber-400 font-serif italic">VERITAS IN OMNIBUS</span>
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        </div>
      </div>

      {/* Output Console */}
      <div
        ref={consoleBodyRef}
        className="flex-1 p-4 overflow-y-auto space-y-3 text-xs leading-relaxed scrollbar-thin scrollbar-thumb-cyan-500/20"
      >
        {history.map((h, i) => (
          <div key={i} className="space-y-1">
            {h.command && (
              <div className="flex items-center gap-2 text-cyan-400 font-bold">
                <span className="text-slate-500">&gt;</span>
                <span>{h.command}</span>
              </div>
            )}
            <div
              className={`whitespace-pre-wrap pl-3 border-l-2 ${
                h.type === 'success'
                  ? 'border-emerald-400 text-emerald-300 bg-emerald-950/20 p-2 rounded-r'
                  : h.type === 'highlight'
                  ? 'border-amber-400 text-amber-200 bg-amber-950/20 p-2 rounded-r'
                  : h.type === 'warning'
                  ? 'border-red-400 text-red-300'
                  : 'border-cyan-500/30 text-slate-300'
              }`}
            >
              {h.response}
            </div>
          </div>
        ))}
      </div>

      {/* Input Line */}
      <form onSubmit={handleCommand} className="bg-black/80 p-3 border-t border-cyan-500/20 flex items-center gap-2">
        <span className="text-cyan-400 font-bold">&gt;</span>
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder="look, examine document, take document, inventory, north, decrypt..."
          className="flex-1 bg-transparent text-white focus:outline-none text-xs font-mono placeholder-slate-600"
        />
        <button
          type="submit"
          className="px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded text-[10px] uppercase font-bold transition-all"
        >
          Execute
        </button>
      </form>
    </div>
  );
};
