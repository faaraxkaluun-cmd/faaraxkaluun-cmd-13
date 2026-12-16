<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

- Customer menus live at `/r/$slug` (QR adds `?table=N`); `/` is the public SaaS landing. Why: each restaurant is a tenant addressed by its slug.
- Restaurant self-signup goes through `inscrireRestaurant` server fn (creates user, restaurant, ADMIN_RESTAURANT profile atomically). Why: needs admin API and rollback.
- Subscription status is changed only by SUPER_ADMIN (DB trigger); suspended restaurants cannot receive orders (DB trigger). Why: enforce at the database, not UI.
- `_authenticated/route.tsx` gates each page by role via `peutAcceder`. Why: single place for role routing.
