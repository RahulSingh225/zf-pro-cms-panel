import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { getRedemptionChannels, updateRedemptionChannel, RedemptionChannelName } from '../../services/ApiService';

interface Channel {
    channel: Exclude<RedemptionChannelName, 'ALL'>;
    isEnabled: boolean;
    disabledMessage: string | null;
    updatedAt: string | null;
}

const LABELS: Record<Channel['channel'], { title: string; description: string }> = {
    'UPI': { title: 'UPI', description: 'Cash payout to the member\'s UPI ID.' },
    'Bank Transfer': { title: 'Bank Transfer', description: 'Cash payout to the member\'s bank account.' },
    'Market Products': { title: 'Marketplace', description: 'Placing marketplace (Amazon) product orders with points.' },
    'Voucher': { title: 'Voucher (GyFTR)', description: 'Opening the voucher store and placing voucher orders with points.' },
};

const RedemptionChannels: React.FC = () => {
    const [channels, setChannels] = useState<Channel[]>([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState<string | null>(null);
    const [message, setMessage] = useState('');

    const load = async () => {
        setLoading(true);
        try {
            const res = await getRedemptionChannels();
            setChannels(res?.data?.data || []);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Failed to load redemption channels');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const change = async (channel: RedemptionChannelName, isEnabled: boolean) => {
        const target = channel === 'ALL' ? 'ALL redemption channels' : LABELS[channel].title;
        if (!window.confirm(`${isEnabled ? 'Turn ON' : 'Turn OFF'} ${target}? This affects all mobile users immediately.`)) return;
        setBusy(channel);
        try {
            const res = await updateRedemptionChannel(channel, isEnabled, message.trim() || undefined);
            setChannels(res?.data?.data ? (Array.isArray(res.data.data) ? res.data.data : channels.map(c => c.channel === res.data.data.channel ? res.data.data : c)) : channels);
            toast.success(`${target} ${isEnabled ? 'enabled' : 'disabled'}`);
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Update failed');
        } finally {
            setBusy(null);
        }
    };

    const allOff = channels.length > 0 && channels.every(c => !c.isEnabled);

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#f4f6fa] py-12 px-4">
            <div className="w-full max-w-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-2xl font-bold text-gray-900">Redemption Channels</h1>
                    <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                        Switch redemption on or off for each channel. When a channel is off, the mobile app
                        will not let members redeem through it. Changes apply on the very next request.
                    </p>
                </div>

                <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-7 mb-6">
                    <label className="block text-xs font-semibold text-gray-600 mb-1">
                        Message shown to members when a channel is turned off (optional)
                    </label>
                    <input
                        type="text"
                        maxLength={255}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Redemption is temporarily unavailable. Please try again later."
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-6"
                    />

                    {loading ? (
                        <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
                    ) : (
                        <>
                            {channels.map((c) => (
                                <div key={c.channel} className="flex items-center justify-between py-4 border-b border-gray-100">
                                    <div className="pr-4">
                                        <p className="text-sm font-semibold text-gray-800">{LABELS[c.channel]?.title || c.channel}</p>
                                        <p className="text-xs text-gray-500 mt-0.5">{LABELS[c.channel]?.description}</p>
                                        {!c.isEnabled && c.disabledMessage && (
                                            <p className="text-xs text-red-600 mt-1">Message: {c.disabledMessage}</p>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        disabled={busy !== null}
                                        onClick={() => change(c.channel, !c.isEnabled)}
                                        aria-pressed={c.isEnabled}
                                        className="flex items-center gap-2 disabled:opacity-50"
                                    >
                                        <span className="text-xs font-semibold" style={{ color: c.isEnabled ? '#0a6640' : '#b91c1c' }}>
                                            {c.isEnabled ? 'ON' : 'OFF'}
                                        </span>
                                        <span
                                            className="relative inline-block w-11 h-6 rounded-full transition-colors"
                                            style={{ background: c.isEnabled ? '#0a6640' : '#d1d5db' }}
                                        >
                                            <span
                                                className="absolute top-0.5 w-5 h-5 bg-white rounded-full transition-all"
                                                style={{ left: c.isEnabled ? '22px' : '2px' }}
                                            />
                                        </span>
                                    </button>
                                </div>
                            ))}

                            <div className="flex justify-end pt-6">
                                <button
                                    type="button"
                                    disabled={busy !== null}
                                    onClick={() => change('ALL', allOff)}
                                    className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white disabled:opacity-50"
                                    style={{ background: allOff ? '#0a6640' : '#b91c1c' }}
                                >
                                    {allOff ? 'Turn ON all redemptions' : 'Turn OFF all redemptions'}
                                </button>
                            </div>
                        </>
                    )}
                </div>

                <p className="text-xs text-gray-500 text-center">
                    Redemptions already placed are not affected. Only <strong>Evolve Admin</strong> users can change this.
                </p>
            </div>
        </div>
    );
};

export default RedemptionChannels;
