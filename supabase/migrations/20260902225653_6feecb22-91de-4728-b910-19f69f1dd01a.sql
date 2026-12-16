CREATE SEQUENCE IF NOT EXISTS public.commandes_numero_seq;

ALTER TABLE public.commandes
  ADD COLUMN numero bigint NOT NULL DEFAULT nextval('public.commandes_numero_seq');

ALTER SEQUENCE public.commandes_numero_seq OWNED BY public.commandes.numero;

GRANT USAGE, SELECT ON SEQUENCE public.commandes_numero_seq TO anon, authenticated, service_role;

CREATE UNIQUE INDEX commandes_numero_key ON public.commandes (numero);