import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Delete,
  History,
  Mic,
  MicOff,
  Pause,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomSelect } from '../../../components/common/FormControls';
import { useSoftphoneStore } from '../../../store/softphoneStore';

const DIALPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

function formatDuration(sec = 0) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function getStatusPill(regStatus) {
  if (regStatus === 'REGISTERED') {
    return { label: 'SIP Registered', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' };
  }
  if (regStatus === 'CONNECTING') {
    return { label: 'Connecting...', cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500 animate-pulse' };
  }
  if (regStatus === 'DISCONNECTED') {
    return { label: 'SIP Offline', cls: 'bg-rose-100 text-rose-700', dot: 'bg-rose-500' };
  }
  return { label: 'Simulator Mode', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' };
}

export function SoftphoneWidget() {
  const queryClient = useQueryClient();
  const audioRef = useRef(null);
  const [view, setView] = useState('dialpad');
  const [showDtmf, setShowDtmf] = useState(false);
  const [disposition, setDisposition] = useState('CONFIRMED');
  const [notes, setNotes] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const {
    isOpen,
    dialNumber,
    regStatus,
    regError,
    pbxConfig,
    callState,
    activeCallMeta,
    isMuted,
    isHeld,
    elapsedSeconds,
    lastEndedCall,
    setAudioElement,
    setOpen,
    toggleOpen,
    setDialNumber,
    appendDigit,
    clearLastEndedCall,
    initSoftphone,
    startCall,
    answerCall,
    hangupCall,
    toggleMute,
    toggleHold,
    sendDtmf,
    simulateIncomingCall,
  } = useSoftphoneStore();

  useEffect(() => {
    setAudioElement(audioRef.current);
    initSoftphone();
  }, [initSoftphone, setAudioElement]);

  const { data: callLogs = [], refetch: refetchLogs } = useQuery({
    queryKey: ['inbox', 'call-logs'],
    queryFn: () => adminApi.getCallLogs({ limit: 30 }),
    enabled: isOpen && view === 'logs',
  });

  const pill = getStatusPill(regStatus);

  const handleSaveDisposition = async () => {
    if (!lastEndedCall?.callLogId) {
      clearLastEndedCall();
      return;
    }
    setSavingNote(true);
    try {
      await adminApi.updateCallLog(lastEndedCall.callLogId, {
        disposition,
        notes,
      });
      toast.success('Call note saved');
      setNotes('');
      clearLastEndedCall();
      queryClient.invalidateQueries({ queryKey: ['inbox', 'call-logs'] });
    } catch {
      toast.error('Failed to save call note');
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <>
      <audio ref={audioRef} autoPlay playsInline className="hidden" />

      {/* Floating Launcher Pill */}
      {!isOpen && (
        <button
          type="button"
          onClick={toggleOpen}
          className={`fixed right-5 bottom-5 z-40 inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold shadow-lg transition hover:scale-105 ${
            callState !== 'IDLE'
              ? 'animate-pulse bg-emerald-600 text-white'
              : 'bg-slate-900 text-white hover:bg-indigo-600'
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${pill.dot}`} />
          <Phone className="h-4 w-4" />
          <span>
            {callState === 'IN_CALL'
              ? formatDuration(elapsedSeconds)
              : callState === 'RINGING_IN'
                ? 'Incoming Call!'
                : 'Softphone'}
          </span>
        </button>
      )}

      {/* Expanded Softphone Panel */}
      {isOpen && (
        <div className="fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-[340px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-bold">Call Center Softphone</span>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${pill.cls}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${pill.dot}`} />
                  {pill.label}
                </span>
                {pbxConfig?.pbxExtension && (
                  <span className="font-mono text-[10px] text-slate-300">
                    Ext {pbxConfig.pbxExtension}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={initSoftphone}
                title="Reconnect SIP"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {regError && regStatus === 'DISCONNECTED' && (
            <div className="bg-rose-50 px-3 py-1.5 text-[10px] font-medium text-rose-700">
              {regError}
            </div>
          )}

          {/* Active Call View */}
          {callState !== 'IDLE' && activeCallMeta ? (
            <div className="space-y-4 p-4">
              <div className="rounded-2xl bg-slate-50 p-4 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {callState === 'RINGING_IN'
                    ? 'Incoming Call'
                    : callState === 'DIALING'
                      ? 'Dialing...'
                      : 'Connected'}
                </p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {activeCallMeta.contactName}
                </p>
                <p className="font-mono text-xs text-slate-500">{activeCallMeta.phoneNumber}</p>
                {callState === 'IN_CALL' && (
                  <p className="mt-2 font-mono text-xl font-bold text-emerald-600">
                    {formatDuration(elapsedSeconds)}
                  </p>
                )}
                {activeCallMeta.customer360?.stats && (
                  <p className="mt-2 text-[10px] text-slate-500">
                    {activeCallMeta.customer360.stats.totalOrders || 0} orders ·{' '}
                    {activeCallMeta.customer360.customer?.tier || 'Standard'}
                  </p>
                )}
              </div>

              {callState === 'RINGING_IN' ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={answerCall}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Phone className="h-4 w-4" /> Answer
                  </button>
                  <button
                    type="button"
                    onClick={hangupCall}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    <PhoneOff className="h-4 w-4" /> Reject
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={toggleMute}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[10px] font-semibold ${
                        isMuted
                          ? 'border-rose-300 bg-rose-50 text-rose-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {isMuted ? 'Unmute' : 'Mute'}
                    </button>
                    <button
                      type="button"
                      onClick={toggleHold}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[10px] font-semibold ${
                        isHeld
                          ? 'border-amber-300 bg-amber-50 text-amber-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {isHeld ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                      {isHeld ? 'Resume' : 'Hold'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDtmf((v) => !v)}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2.5 text-[10px] font-semibold ${
                        showDtmf
                          ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-mono text-sm leading-none">#</span>
                      Keypad
                    </button>
                  </div>

                  {showDtmf && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {DIALPAD_KEYS.map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => sendDtmf(k)}
                          className="rounded-lg border border-slate-200 py-2 font-mono text-xs font-bold text-slate-800 hover:bg-slate-100"
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={hangupCall}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    <PhoneOff className="h-4 w-4" /> End Call
                  </button>
                </>
              )}
            </div>
          ) : lastEndedCall ? (
            /* Post-Call Disposition */
            <div className="space-y-3 p-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-slate-900">Call Ended · {lastEndedCall.contactName}</p>
                  <p className="text-[10px] text-slate-500">
                    Duration: {formatDuration(lastEndedCall.durationSeconds)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearLastEndedCall}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                >
                  Skip
                </button>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Call Outcome</label>
                <CustomSelect
                  value={disposition}
                  onChange={setDisposition}
                  options={[
                    { value: 'CONFIRMED', label: 'Order Confirmed' },
                    { value: 'NO_ANSWER', label: 'No Answer' },
                    { value: 'CALLBACK', label: 'Callback Requested' },
                    { value: 'CANCELLED', label: 'Order Cancelled' },
                    { value: 'INQUIRY', label: 'General Inquiry' },
                    { value: 'OTHER', label: 'Other' },
                  ]}
                />
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Agent call notes..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleSaveDisposition}
                disabled={savingNote}
                className="min-h-[38px] w-full rounded-xl bg-slate-900 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
              >
                {savingNote ? 'Saving...' : 'Save Call Outcome'}
              </button>
            </div>
          ) : (
            /* Idle: Dialpad or Logs */
            <>
              <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setView('dialpad')}
                  className={`flex items-center justify-center gap-1.5 py-2.5 ${
                    view === 'dialpad' ? 'border-b-2 border-slate-900 bg-white text-slate-900' : 'text-slate-500'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" /> Dialpad
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView('logs');
                    refetchLogs();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 ${
                    view === 'logs' ? 'border-b-2 border-slate-900 bg-white text-slate-900' : 'text-slate-500'
                  }`}
                >
                  <History className="h-3.5 w-3.5" /> Call Logs
                </button>
              </div>

              {view === 'dialpad' ? (
                <div className="space-y-3 p-4">
                  <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <input
                      value={dialNumber}
                      onChange={(e) => setDialNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full bg-transparent font-mono text-base font-bold text-slate-900 outline-none"
                    />
                    {dialNumber && (
                      <button
                        type="button"
                        onClick={() => setDialNumber(dialNumber.slice(0, -1))}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        <Delete className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {DIALPAD_KEYS.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => appendDigit(k)}
                        className="rounded-xl border border-slate-200 py-2.5 font-mono text-sm font-bold text-slate-800 transition hover:bg-slate-100 active:scale-95"
                      >
                        {k}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startCall(dialNumber)}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Phone className="h-4 w-4" /> Call Now
                    </button>
                    {regStatus === 'SIMULATOR' && (
                      <button
                        type="button"
                        onClick={() => simulateIncomingCall(dialNumber || '01712345678')}
                        title="Simulate Incoming Call"
                        className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <PhoneIncoming className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                  {callLogs.length === 0 ? (
                    <p className="p-6 text-center text-xs text-slate-400">No calls logged yet.</p>
                  ) : (
                    callLogs.map((c) => (
                      <div key={c._id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          {c.status === 'MISSED' || c.status === 'REJECTED' ? (
                            <PhoneMissed className="h-4 w-4 shrink-0 text-rose-500" />
                          ) : c.direction === 'INBOUND' ? (
                            <PhoneIncoming className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <PhoneOutgoing className="h-4 w-4 shrink-0 text-indigo-600" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {c.contactName || c.phoneNumber}
                            </p>
                            <p className="truncate text-[10px] text-slate-500">
                              {c.phoneNumber} · {formatDuration(c.durationSeconds)} · {c.disposition !== 'NONE' ? c.disposition : c.status}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => startCall(c.phoneNumber)}
                          className="rounded-lg border border-slate-200 p-1.5 text-emerald-600 hover:bg-emerald-50"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </>
  );
}
