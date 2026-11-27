import { CalendarCheck, CheckCircle2, Clock, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import api, { extractErrorMessage } from '../../services/api.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useToastStore } from '../../store/useOrderStore.js';

export default function ReservationPage() {
  const user = useAuthStore((s) => s.user);
  const addToast = useToastStore((s) => s.addToast);

  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [guests, setGuests] = useState(2);
  const [selectedTime, setSelectedTime] = useState('19:30');
  const [slots, setSlots] = useState([]);
  const [checkingSlots, setCheckingSlots] = useState(false);
  const [confirmedReservation, setConfirmedReservation] = useState(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      customerName: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      specialRequests: '',
    },
  });

  useEffect(() => {
    if (user) {
      setValue('customerName', user.name || '');
      setValue('email', user.email || '');
      if (user.phone) setValue('phone', user.phone);
    }
  }, [user, setValue]);

  useEffect(() => {
    let active = true;
    (async () => {
      setCheckingSlots(true);
      try {
        const { data } = await api.get('/reservations/availability', {
          params: { date, guests },
        });
        if (!active) return;
        setSlots(data.slots || []);
        const firstAvailable = (data.slots || []).find((s) => s.available);
        if (firstAvailable && !(data.slots || []).find((s) => s.time === selectedTime && s.available)) {
          setSelectedTime(firstAvailable.time);
        }
      } catch {
        if (active) setSlots([]);
      } finally {
        if (active) setCheckingSlots(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [date, guests]);

  const onSubmit = async (values) => {
    try {
      const { data } = await api.post('/reservations', {
        ...values,
        date,
        time: selectedTime,
        numberOfGuests: Number(guests),
      });
      setConfirmedReservation(data.reservation);
      addToast('Table reservation submitted');
    } catch (err) {
      addToast(extractErrorMessage(err, 'Could not complete reservation'), 'error');
    }
  };

  if (confirmedReservation) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-5">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <div>
            <p className="text-xs font-mono text-zinc-500">
              Code {confirmedReservation.reservationCode}
            </p>
            <h1 className="font-display text-3xl font-bold text-[#18181B] mt-1">
              Reservation Requested
            </h1>
            <p className="text-sm text-zinc-600 mt-2">
              We have received your table request for{' '}
              <strong>{confirmedReservation.numberOfGuests} guests</strong> on{' '}
              <strong className="font-mono">{confirmedReservation.date}</strong> at{' '}
              <strong className="font-mono">{confirmedReservation.time}</strong>.
            </p>
          </div>

          <div className="bg-[#FAFAF9] border border-zinc-200 rounded-xl p-4 text-left text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-zinc-500">Status</span>
              <span className="font-semibold text-[#EA580C]">{confirmedReservation.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Assigned Table</span>
              <span className="font-mono font-semibold text-[#18181B]">
                {confirmedReservation.tableNumber || 'Pending host assignment'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {user && (
              <Link
                to="/dashboard"
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#18181B] text-white hover:bg-zinc-800"
              >
                Track in My Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={() => setConfirmedReservation(null)}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg border border-zinc-300 text-[#18181B] hover:bg-zinc-50 cursor-pointer"
            >
              Book Another Table
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#18181B]">
          Reserve a Table
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Select your date, party size, and seating time. Live table availability updates automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Date, Guests & Slot Picker */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-6 space-y-6">
          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-2">
              <CalendarCheck className="w-3.5 h-3.5 inline mr-1.5 text-[#EA580C]" />
              Reservation Date
            </label>
            <input
              type="date"
              min={today}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] font-mono focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-2">
              <Users className="w-3.5 h-3.5 inline mr-1.5 text-[#EA580C]" />
              Party Size
            </label>
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((num) => (
                <option key={num} value={num}>
                  {num} {num === 1 ? 'Guest' : 'Guests'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-2.5">
              <Clock className="w-3.5 h-3.5 inline mr-1.5 text-[#EA580C]" />
              Available Time Slots
            </label>
            {checkingSlots ? (
              <div className="grid grid-cols-3 gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="h-10 bg-zinc-100 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {slots.map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    onClick={() => setSelectedTime(slot.time)}
                    className={`py-2.5 px-2 text-xs font-mono tabular-nums font-semibold rounded-lg border transition-colors cursor-pointer disabled:cursor-not-allowed ${
                      !slot.available
                        ? 'bg-zinc-100 text-zinc-400 border-zinc-200 line-through'
                        : selectedTime === slot.time
                        ? 'bg-[#EA580C] text-white border-[#EA580C]'
                        : 'bg-[#FAFAF9] text-[#18181B] border-zinc-200 hover:border-[#EA580C]'
                    }`}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Guest Details Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-5"
        >
          <h2 className="text-lg font-semibold text-[#18181B]">Guest Information</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                {...register('customerName', { required: 'Name is required', minLength: 2 })}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
              />
              {errors.customerName && (
                <p className="text-xs text-red-600 mt-1">{errors.customerName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
                Contact Phone *
              </label>
              <input
                type="tel"
                {...register('phone', { required: 'Phone number is required', minLength: 7 })}
                placeholder="+1 (415) 555-0144"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
              />
              {errors.phone && (
                <p className="text-xs text-red-600 mt-1">{errors.phone.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              {...register('email')}
              placeholder="guest@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#18181B] mb-1.5">
              Special Requests &amp; Dietary Notes
            </label>
            <textarea
              rows={3}
              {...register('specialRequests')}
              placeholder="Allergies, celebration occasion, patio or hearth seating preference..."
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-[#FAFAF9] focus:outline-none focus:border-[#EA580C]"
            />
          </div>

          <div className="pt-2 flex items-center justify-between gap-4 border-t border-zinc-100">
            <div className="text-xs text-zinc-500">
              Booking <strong className="text-[#18181B] font-mono">{date}</strong> at{' '}
              <strong className="text-[#18181B] font-mono">{selectedTime}</strong> for{' '}
              <strong className="text-[#18181B]">{guests}</strong>
            </div>
            <button
              type="submit"
              disabled={isSubmitting || !selectedTime}
              className="px-6 py-3 text-sm font-semibold rounded-lg bg-[#EA580C] text-white hover:bg-[#C2410C] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isSubmitting ? 'Submitting...' : 'Confirm Reservation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
