import { create } from 'zustand';
import toast from 'react-hot-toast';
import { adminApi } from '../api/admin.api';
import { playIncomingCallSound } from '../utils/orderSound';

let uaInstance = null;
let currentSession = null;
let timerHandle = null;
let remoteAudioEl = null;

function stopTimer() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
}

function attachRemoteStream(session) {
  if (!session?.connection) return;
  const attach = () => {
    const receivers = session.connection.getReceivers?.() || [];
    const tracks = receivers.map((r) => r.track).filter((t) => t && t.kind === 'audio');
    if (tracks.length > 0 && remoteAudioEl) {
      remoteAudioEl.srcObject = new MediaStream(tracks);
      remoteAudioEl.play?.().catch(() => {});
    }
  };
  attach();
  session.connection.addEventListener?.('track', attach);
}

export const useSoftphoneStore = create((set, get) => ({
  isOpen: false,
  dialNumber: '',
  regStatus: 'UNCONFIGURED',
  regError: '',
  pbxConfig: null,
  callState: 'IDLE',
  activeCallMeta: null,
  isMuted: false,
  isHeld: false,
  elapsedSeconds: 0,
  lastEndedCall: null,
  autoCustomerKey: null,
  drawerOpenCount: 0,

  setAudioElement: (el) => {
    remoteAudioEl = el;
  },

  setAutoCustomerKey: (key) => set({ autoCustomerKey: key || null }),
  registerDrawer: (open) =>
    set((s) => ({
      drawerOpenCount: Math.max(0, s.drawerOpenCount + (open ? 1 : -1)),
    })),
  openActiveCallCustomer360: () => {
    const { activeCallMeta } = get();
    if (!activeCallMeta) return;
    const digits = String(activeCallMeta.phoneNumber || '').replace(/\D/g, '');
    const key =
      activeCallMeta.customer360?.customer?.customerKey ||
      (digits ? `phone:${digits}` : activeCallMeta.phoneNumber);
    if (key) set({ autoCustomerKey: key });
  },

  setOpen: (open) => set({ isOpen: Boolean(open) }),
  toggleOpen: () => set((s) => ({ isOpen: !s.isOpen })),
  setDialNumber: (val) => set({ dialNumber: String(val || '') }),
  appendDigit: (d) => set((s) => ({ dialNumber: `${s.dialNumber}${d}` })),
  clearLastEndedCall: () => set({ lastEndedCall: null }),

  initSoftphone: async () => {
    try {
      const cfg = await adminApi.getSoftphoneCredentials();
      set({ pbxConfig: cfg });

      if (uaInstance) {
        try {
          uaInstance.stop();
        } catch {
          // ignore
        }
        uaInstance = null;
      }

      if (!cfg?.pbxEnabled || !cfg?.pbxWssUrl || !cfg?.pbxExtension || !cfg?.pbxSipDomain) {
        set({ regStatus: 'SIMULATOR', regError: '' });
        return;
      }

      set({ regStatus: 'CONNECTING', regError: '' });
      const { default: JsSIP } = await import('jssip');
      const socket = new JsSIP.WebSocketInterface(cfg.pbxWssUrl);
      const sipUri = `sip:${cfg.pbxExtension}@${cfg.pbxSipDomain}`;

      uaInstance = new JsSIP.UA({
        sockets: [socket],
        uri: sipUri,
        authorization_user: cfg.pbxAuthUser || cfg.pbxExtension,
        password: cfg.pbxPassword || '',
        display_name: cfg.pbxDisplayName || cfg.pbxExtension,
        register: true,
        session_timers: false,
      });

      uaInstance.on('registered', () => {
        set({ regStatus: 'REGISTERED', regError: '' });
      });

      uaInstance.on('unregistered', () => {
        set({ regStatus: 'DISCONNECTED' });
      });

      uaInstance.on('registrationFailed', (e) => {
        set({
          regStatus: 'DISCONNECTED',
          regError: e?.cause || 'SIP registration failed',
        });
      });

      uaInstance.on('newRTCSession', async ({ originator, session }) => {
        if (originator !== 'remote') return;
        if (currentSession) {
          session.terminate();
          return;
        }
        currentSession = session;
        const callerNum = session.remote_identity?.uri?.user || 'Unknown';
        const callerName = session.remote_identity?.display_name || callerNum;

        let callLog = null;
        let customer360 = null;
        try {
          const res = await adminApi.createCallLog({
            direction: 'INBOUND',
            provider: cfg.pbxProvider,
            extension: cfg.pbxExtension,
            phoneNumber: callerNum,
            status: 'RINGING',
            mode: 'WEBRTC',
          });
          callLog = res.call;
          customer360 = res.customer360;
        } catch {
          // ignore log failure
        }

        set({
          isOpen: true,
          callState: 'RINGING_IN',
          elapsedSeconds: 0,
          isMuted: false,
          isHeld: false,
          lastEndedCall: null,
          autoCustomerKey: customer360 ? (customer360.customer?.customerKey || callLog?.customerKey || null) : get().autoCustomerKey,
          activeCallMeta: {
            callLogId: callLog?._id || null,
            phoneNumber: callerNum,
            contactName: customer360?.customer?.name || callerName,
            direction: 'INBOUND',
            customer360,
            mode: 'WEBRTC',
          },
        });
        playIncomingCallSound();

        session.on('accepted', () => {
          attachRemoteStream(session);
          stopTimer();
          timerHandle = setInterval(() => {
            set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
          }, 1000);
          set({ callState: 'IN_CALL' });
          if (callLog?._id) {
            adminApi.updateCallLog(callLog._id, { status: 'ANSWERED' }).catch(() => {});
          }
        });

        session.on('ended', () => {
          get()._finalizeCall('COMPLETED');
        });
        session.on('failed', () => {
          get()._finalizeCall('MISSED');
        });
      });

      uaInstance.start();
    } catch (err) {
      if (err?.response?.status === 403 || err?.response?.status === 401) {
        set({ pbxConfig: null, regStatus: 'SIMULATOR', regError: '' });
        return;
      }
      set({
        regStatus: 'SIMULATOR',
        regError: err?.message || 'Unable to initialize SIP',
      });
    }
  },

  startCall: async (rawPhone, { orderId = null } = {}) => {
    const target = String(rawPhone || get().dialNumber || '').trim();
    if (!target) {
      toast.error('Enter a phone number to call');
      return;
    }

    const { pbxConfig, regStatus, callState } = get();
    if (callState !== 'IDLE') {
      toast.error('Another call is currently active');
      return;
    }

    set({ isOpen: true, dialNumber: target, lastEndedCall: null, elapsedSeconds: 0, isMuted: false, isHeld: false });

    const useWebRtc = regStatus === 'REGISTERED' && uaInstance && pbxConfig?.pbxSipDomain;
    let callLog = null;
    let customer360 = null;

    try {
      const res = await adminApi.createCallLog({
        direction: 'OUTBOUND',
        provider: pbxConfig?.pbxProvider || 'freepbx',
        extension: pbxConfig?.pbxExtension || '',
        phoneNumber: target,
        status: 'RINGING',
        orderId,
        mode: useWebRtc ? 'WEBRTC' : 'SIMULATED',
      });
      callLog = res.call;
      customer360 = res.customer360;
    } catch {
      // ignore
    }

    set({
      callState: 'DIALING',
      activeCallMeta: {
        callLogId: callLog?._id || null,
        phoneNumber: target,
        contactName: customer360?.customer?.name || target,
        direction: 'OUTBOUND',
        orderId,
        customer360,
        mode: useWebRtc ? 'WEBRTC' : 'SIMULATED',
      },
    });

    if (useWebRtc) {
      const iceServers = [];
      if (pbxConfig.pbxStunServer) iceServers.push({ urls: pbxConfig.pbxStunServer });
      if (pbxConfig.pbxTurnServer) {
        iceServers.push({
          urls: pbxConfig.pbxTurnServer,
          username: pbxConfig.pbxTurnUsername || undefined,
          credential: pbxConfig.pbxTurnPassword || undefined,
        });
      }

      const session = uaInstance.call(`sip:${target}@${pbxConfig.pbxSipDomain}`, {
        mediaConstraints: { audio: true, video: false },
        pcConfig: { iceServers },
      });
      currentSession = session;

      session.on('peerconnection', ({ peerconnection }) => {
        peerconnection.addEventListener?.('track', () => attachRemoteStream(session));
      });
      session.on('accepted', () => {
        attachRemoteStream(session);
        stopTimer();
        timerHandle = setInterval(() => {
          set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
        }, 1000);
        set({ callState: 'IN_CALL' });
        if (callLog?._id) {
          adminApi.updateCallLog(callLog._id, { status: 'ANSWERED' }).catch(() => {});
        }
      });
      session.on('ended', () => get()._finalizeCall('COMPLETED'));
      session.on('failed', (e) => {
        toast.error(e?.cause || 'Call failed');
        get()._finalizeCall('FAILED');
      });
    } else {
      // Simulator fallback when IP PBX WSS isn't connected yet
      setTimeout(() => {
        if (get().callState !== 'DIALING') return;
        stopTimer();
        timerHandle = setInterval(() => {
          set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
        }, 1000);
        set({ callState: 'IN_CALL' });
        if (callLog?._id) {
          adminApi.updateCallLog(callLog._id, { status: 'ANSWERED' }).catch(() => {});
        }
      }, 900);
    }
  },

  answerCall: () => {
    const { callState, pbxConfig, activeCallMeta } = get();
    if (callState !== 'RINGING_IN') return;

    if (currentSession) {
      const iceServers = [];
      if (pbxConfig?.pbxStunServer) iceServers.push({ urls: pbxConfig.pbxStunServer });
      currentSession.answer({
        mediaConstraints: { audio: true, video: false },
        pcConfig: { iceServers },
      });
    } else {
      // Simulated incoming answer
      stopTimer();
      timerHandle = setInterval(() => {
        set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
      }, 1000);
      set({ callState: 'IN_CALL' });
      if (activeCallMeta?.callLogId) {
        adminApi.updateCallLog(activeCallMeta.callLogId, { status: 'ANSWERED' }).catch(() => {});
      }
    }
  },

  hangupCall: () => {
    const { callState } = get();
    if (currentSession) {
      try {
        currentSession.terminate();
      } catch {
        // ignore
      }
      currentSession = null;
    }
    const finalStatus = callState === 'RINGING_IN' ? 'REJECTED' : 'COMPLETED';
    get()._finalizeCall(finalStatus);
  },

  toggleMute: () => {
    const next = !get().isMuted;
    if (currentSession) {
      try {
        if (next) currentSession.mute({ audio: true });
        else currentSession.unmute({ audio: true });
      } catch {
        // ignore
      }
    }
    set({ isMuted: next });
  },

  toggleHold: () => {
    const next = !get().isHeld;
    if (currentSession) {
      try {
        if (next) currentSession.hold();
        else currentSession.unhold();
      } catch {
        // ignore
      }
    }
    set({ isHeld: next });
  },

  sendDtmf: (digit) => {
    if (currentSession) {
      try {
        currentSession.sendDTMF(digit);
      } catch {
        // ignore
      }
    }
    set((s) => ({ dialNumber: `${s.dialNumber}${digit}` }));
  },

  simulateIncomingCall: async (phoneNumber = '01739907183') => {
    if (get().callState !== 'IDLE') return;
    let callLog = null;
    let customer360 = null;
    try {
      const res = await adminApi.createCallLog({
        direction: 'INBOUND',
        provider: get().pbxConfig?.pbxProvider || 'freepbx',
        extension: get().pbxConfig?.pbxExtension || '1001',
        phoneNumber,
        status: 'RINGING',
        mode: 'SIMULATED',
      });
      callLog = res.call;
      customer360 = res.customer360;
    } catch {
      // ignore
    }
    set({
      isOpen: true,
      callState: 'RINGING_IN',
      elapsedSeconds: 0,
      lastEndedCall: null,
      autoCustomerKey: customer360 ? (customer360.customer?.customerKey || callLog?.customerKey || null) : get().autoCustomerKey,
      activeCallMeta: {
        callLogId: callLog?._id || null,
        phoneNumber,
        contactName: customer360?.customer?.name || phoneNumber,
        direction: 'INBOUND',
        customer360,
        mode: 'SIMULATED',
      },
    });
    playIncomingCallSound();
  },

  _finalizeCall: (finalStatus) => {
    stopTimer();
    currentSession = null;
    const { activeCallMeta, elapsedSeconds } = get();
    if (activeCallMeta?.callLogId) {
      adminApi
        .updateCallLog(activeCallMeta.callLogId, {
          status: finalStatus,
          durationSeconds: elapsedSeconds,
          endedAt: new Date().toISOString(),
        })
        .catch(() => {});
    }
    set({
      callState: 'IDLE',
      isMuted: false,
      isHeld: false,
      lastEndedCall: activeCallMeta
        ? {
            callLogId: activeCallMeta.callLogId,
            phoneNumber: activeCallMeta.phoneNumber,
            contactName: activeCallMeta.contactName,
            durationSeconds: elapsedSeconds,
          }
        : null,
      activeCallMeta: null,
      elapsedSeconds: 0,
    });
  },
}));
