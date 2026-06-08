
-- Daily check-ins table
CREATE TABLE public.daily_checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  checkin_date date NOT NULL DEFAULT CURRENT_DATE,
  has_plan boolean NOT NULL DEFAULT false,
  mood text NOT NULL,
  suitable_to_trade boolean NOT NULL DEFAULT true,
  traded_today boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, checkin_date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_checkins TO authenticated;
GRANT ALL ON public.daily_checkins TO service_role;

ALTER TABLE public.daily_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own daily checkins"
ON public.daily_checkins FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_daily_checkins_updated_at
BEFORE UPDATE ON public.daily_checkins
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Add reviewed_at to trades
ALTER TABLE public.trades ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
