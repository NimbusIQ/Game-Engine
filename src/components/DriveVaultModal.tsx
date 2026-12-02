import React, { useState } from 'react';
import { 
  FolderGit2, HardDrive, Cloud, Download, Upload, 
  FileCode, Play, X, Check, ShieldAlert, Sparkles, Database
} from 'lucide-react';
import { DRIVE_ARCHIVE_ITEMS, driveStorageService } from '../services/driveStorageService';
import { DriveFolderItem, GameModConfig } from '../types/game';

interface DriveVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadGameConfig: (config: GameModConfig) => void;
  currentConfig: GameModConfig;
}

export const DriveVaultModal: React.FC<DriveVaultModalProps> = ({
  isOpen,
  onClose,
  onLoadGameConfig,
  currentConfig,
}) => {
  const [activeTab, setActiveTab] = useState<'drive' | 'harddrive'>('drive');
  const [selectedItem, setSelectedItem] = useState<DriveFolderItem | null>(DRIVE_ARCHIVE_ITEMS[0]);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.title && (parsed.enemyArchetypes || parsed.difficultyMultiplier)) {
          const config: GameModConfig = {
            id: parsed.id || `mod_upload_${Date.now()}`,
            title: parsed.title,
            description: parsed.description || 'Imported from local hard drive.',
            author: parsed.author || 'Local Developer',
            version: parsed.version || '1.0.0',
            difficultyMultiplier: Number(parsed.difficultyMultiplier) || 1.0,
            playerSpeed: Number(parsed.playerSpeed) || 0.65,
            bulletSpeed: Number(parsed.bulletSpeed) || 10,
            enemySpawnRate: Number(parsed.enemySpawnRate) || 40,
            enemyArchetypes: parsed.enemyArchetypes || ['scout', 'tank'],
            specialRule: parsed.specialRule || 'Custom hard drive injection parameters.',
            palette: parsed.palette || {
              bg: '#050505',
              player: '#00D1FF',
              accent: '#3B82F6',
            },
          };
          onLoadGameConfig(config);
          setUploadStatus(`Successfully mounted "${config.title}" into the engine!`);
        } else {
          setUploadStatus('Invalid game format. Ensure it contains title and archetype configurations.');
        }
      } catch {
        setUploadStatus('Error reading file. Ensure it is valid JSON or .aisgame format.');
      }
    };
    reader.readAsText(file);
  };

  const handleExportCurrent = () => {
    driveStorageService.exportGameToHardDrive(currentConfig);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-cyan-500/30 w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <FolderGit2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight text-white flex items-center gap-2">
                Storage & Shared Folders Vault
              </h2>
              <p className="text-xs text-slate-400">
                Google Drive Shared Folders & Local Hard Drive Game Build Manager
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="px-6 pt-4 border-b border-white/10 flex gap-4 bg-slate-950/30">
          <button
            onClick={() => setActiveTab('drive')}
            className={`pb-3 px-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'drive'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cloud className="w-4 h-4" /> Google Drive & Shared Drives
          </button>
          <button
            onClick={() => setActiveTab('harddrive')}
            className={`pb-3 px-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'harddrive'
                ? 'border-cyan-400 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HardDrive className="w-4 h-4" /> Local Hard Drive Builds (.aisgame)
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'drive' ? (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Folder list */}
              <div className="md:col-span-5 space-y-2">
                <div className="text-[10px] uppercase font-black tracking-widest text-slate-500 mb-2 flex items-center justify-between">
                  <span>Synced Shared Vault Items</span>
                  <span className="text-cyan-400">Synced Real-Time</span>
                </div>
                {DRIVE_ARCHIVE_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all flex items-start gap-3 ${
                      selectedItem?.id === item.id
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                        : 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-black/40 border border-white/10 text-cyan-400 shrink-0">
                      {item.type === 'game_build' ? (
                        <FileCode className="w-4 h-4" />
                      ) : (
                        <Database className="w-4 h-4" />
                      )}
                    </div>
                    <div className="overflow-hidden flex-1">
                      <div className="text-xs font-bold truncate">{item.name}</div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                        <span className="capitalize">{item.source.replace('_', ' ')}</span>
                        <span>•</span>
                        <span>{item.size}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* Selected Item Detail */}
              <div className="md:col-span-7 bg-black/40 border border-white/10 rounded-2xl p-5 flex flex-col justify-between">
                {selectedItem ? (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                          {selectedItem.source.replace('_', ' ')}
                        </span>
                        <h3 className="text-base font-black text-white mt-1">
                          {selectedItem.name}
                        </h3>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Last Modified: {selectedItem.updatedAt}
                        </p>
                      </div>
                    </div>

                    {selectedItem.gameData && (
                      <div className="space-y-3 bg-white/5 rounded-xl p-4 border border-white/5 text-xs">
                        <div className="font-bold text-cyan-300">{selectedItem.gameData.title}</div>
                        <p className="text-slate-300 text-[11px] leading-relaxed">
                          {selectedItem.gameData.description}
                        </p>
                        <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-400 pt-2 border-t border-white/5">
                          <div>Author: {selectedItem.gameData.author}</div>
                          <div>Difficulty Mult: {selectedItem.gameData.difficultyMultiplier}x</div>
                          <div>Bullet Speed: {selectedItem.gameData.bulletSpeed}</div>
                          <div>Archetypes: {selectedItem.gameData.enemyArchetypes?.join(', ')}</div>
                        </div>
                        {selectedItem.gameData.specialRule && (
                          <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[10px]">
                            ⚡ Special Rule: {selectedItem.gameData.specialRule}
                          </div>
                        )}
                      </div>
                    )}

                    {selectedItem.loreText && (
                      <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-200 text-xs leading-relaxed font-mono">
                        <div className="font-bold uppercase tracking-wider text-amber-400 text-[10px] mb-1">
                          Decrypted Illuminati / MCP Archive Text
                        </div>
                        {selectedItem.loreText}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center text-slate-500 text-xs py-12">
                    Select a build or shared archive item to view details
                  </div>
                )}

                {selectedItem?.gameData && (
                  <button
                    onClick={() => {
                      onLoadGameConfig(selectedItem.gameData as GameModConfig);
                      onClose();
                    }}
                    className="mt-6 w-full py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-cyan-500/20 flex items-center justify-center gap-2 transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" /> Mount & Launch Build
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Hard Drive Tab */
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Upload Section */}
                <div className="p-6 bg-white/5 border border-white/10 rounded-2xl space-y-4">
                  <div className="flex items-center gap-2 text-cyan-400">
                    <Upload className="w-5 h-5" />
                    <h3 className="font-bold text-sm uppercase">Mount Local Hard Drive Build</h3>
                  </div>
                  <p className="text-xs text-slate-400">
                    Load any .aisgame or .json game definition created on your local disk.
                  </p>

                  <div className="relative group">
                    <input
                      type="file"
                      accept=".json,.aisgame"
                      onChange={handleFileUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <div className="border-2 border-dashed border-white/20 group-hover:border-cyan-400/60 p-8 rounded-xl flex flex-col items-center justify-center text-center gap-2 transition-all">
                      <HardDrive className="w-8 h-8 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                      <span className="text-xs font-bold text-slate-300">
                        Drop .aisgame / JSON File or Click to Browse
                      </span>
                      <span className="text-[10px] text-slate-500">Supports all custom game presets</span>
                    </div>
                  </div>

                  {uploadStatus && (
                    <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-cyan-300 text-xs flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{uploadStatus}</span>
                    </div>
                  )}
                </div>

                {/* Export Section */}
                <div className="p-6 bg-white/5 border border-white/10 rounded-2xl space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-amber-400">
                      <Download className="w-5 h-5" />
                      <h3 className="font-bold text-sm uppercase">Export to Hard Drive</h3>
                    </div>
                    <p className="text-xs text-slate-400">
                      Save the active game build with all its parameters, difficulty values, and enemy behaviors to your local drive.
                    </p>

                    <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-2 text-xs">
                      <div className="font-bold text-white">Active Build: {currentConfig.title}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Author: {currentConfig.author} | Version: {currentConfig.version}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleExportCurrent}
                    className="w-full py-3 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 transition-all"
                  >
                    <Download className="w-4 h-4" /> Download .aisgame Package
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
