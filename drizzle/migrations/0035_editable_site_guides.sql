CREATE TABLE public.site_guides (
  slug text PRIMARY KEY CHECK (slug IN ('membership','rewards')),
  title_ar text NOT NULL,
  title_en text NOT NULL,
  description_ar text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  example_ar text NOT NULL DEFAULT '',
  example_en text NOT NULL DEFAULT '',
  example_visible boolean NOT NULL DEFAULT true,
  notice_ar text NOT NULL DEFAULT '',
  notice_en text NOT NULL DEFAULT '',
  notice_visible boolean NOT NULL DEFAULT true,
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.site_guides TO anon;
GRANT SELECT, UPDATE ON public.site_guides TO authenticated;
GRANT ALL ON public.site_guides TO service_role;
ALTER TABLE public.site_guides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "guides_read" ON public.site_guides FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "guides_edit" ON public.site_guides FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE FUNCTION public.touch_site_guide() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $fn$
BEGIN
  NEW.slug := OLD.slug;
  IF ROW(NEW.title_ar,NEW.title_en,NEW.description_ar,NEW.description_en,NEW.example_ar,NEW.example_en,NEW.example_visible,NEW.notice_ar,NEW.notice_en,NEW.notice_visible)
     IS DISTINCT FROM
     ROW(OLD.title_ar,OLD.title_en,OLD.description_ar,OLD.description_en,OLD.example_ar,OLD.example_en,OLD.example_visible,OLD.notice_ar,OLD.notice_en,OLD.notice_visible) THEN
    NEW.revision := OLD.revision + 1; NEW.updated_at := now();
  ELSE
    NEW.revision := OLD.revision; NEW.updated_at := OLD.updated_at;
  END IF;
  RETURN NEW;
END $fn$;
CREATE TRIGGER site_guide_updated BEFORE UPDATE ON public.site_guides FOR EACH ROW EXECUTE FUNCTION public.touch_site_guide();

INSERT INTO public.site_guides (slug, title_ar, title_en, description_ar, description_en, example_ar, example_en, notice_ar, notice_en) VALUES
('membership',
 'ترقية العضوية', 'Membership Upgrade',
 'ترتقي عضويتك في قرطاس تلقائياً بإحدى طريقتين: بمشترياتك التراكمية، أو بمرور الوقت. يوضّح الجدول التالي حدّ كل مستوى.',
 'Your Qurtas membership moves up automatically in one of two ways: through your cumulative purchases, or over time. The table below shows the threshold of each tier.',
 $ar$<p>انضم أحمد إلى قرطاس فبدأ من <strong>المستوى 1</strong>.</p><ul><li><p><strong>الترقية بالمشتريات:</strong> اشترى عملات بمجموع 1,050 درهماً. لأن مجموع مشترياته تجاوز حدّ المستوى الأول (1,000 درهم)، ارتقى فوراً إلى <strong>المستوى 2</strong> دون انتظار.</p></li><li><p><strong>الترقية الزمنية:</strong> لو لم يتجاوز الحدّ، لارتقى تلقائياً إلى المستوى 2 بعد 3 سنوات إن كانت له مشتريات، أو بعد 5 سنوات بدونها.</p></li></ul><p>أيهما يتحقق أولاً يرفع مستواك، ولا يلزمك تقديم أي طلب.</p>$ar$,
 $en$<p>Ahmed joined Qurtas and started at <strong>Level 1</strong>.</p><ul><li><p><strong>Upgrade by purchases:</strong> he bought banknotes totalling AED 1,050. Because his total purchases exceeded the Level 1 threshold (AED 1,000), he moved up to <strong>Level 2</strong> immediately.</p></li><li><p><strong>Time-based upgrade:</strong> had he stayed below the threshold, he would have moved up to Level 2 automatically after 3 years with purchases, or after 5 years without any.</p></li></ul><p>Whichever happens first raises your tier, and you never need to submit a request.</p>$en$,
 $ar$<p><strong>حافظ على نشاط حسابك:</strong> بعد 365 يوماً دون نشاط يُخفَّض المستوى درجة واحدة (المستوى 1 لا يُخفَّض)، وبعد 730 يوماً يُؤرشف الحساب. تسجيل الدخول أو الشراء يعيد العدّاد من جديد.</p>$ar$,
 $en$<p><strong>Keep your account active:</strong> after 365 days without activity the tier steps down one level (Level 1 never steps down), and after 730 days the account is archived. Signing in or making a purchase resets the timer.</p>$en$),
('rewards',
 'نقاط مكافآت قرطاس', 'Qurtas Rewards',
 'تكسب نقاط Q-Points بنسبة مئوية من قيمة مشترياتك، وتزداد النسبة كلما ارتقى مستواك. كل نقطة تساوي درهماً واحداً تستخدمه خصماً في مشترياتك القادمة.',
 'You earn Q-Points as a percentage of the value of your purchases, and the percentage grows as your tier rises. Each point is worth one dirham that you can use as a discount on your next purchases.',
 $ar$<p>عضو في <strong>المستوى 3</strong> اشترى عملة ورقية بصافي 1,000 درهم.</p><ul><li><p>نسبة مستواه 2% من قيمة المشتريات.</p></li><li><p>1,000 × 2% = <strong>20 نقطة Q-Points</strong>.</p></li><li><p>تساوي <strong>20 درهماً</strong> يخصمها من طلبه القادم عبر سلة قرطاس.</p></li></ul>$ar$,
 $en$<p>A <strong>Level 3</strong> member buys a banknote with a net value of AED 1,000.</p><ul><li><p>The Level 3 rate is 2% of the purchase value.</p></li><li><p>1,000 × 2% = <strong>20 Q-Points</strong>.</p></li><li><p>That equals <strong>AED 20</strong> off the next order in the Qurtas cart.</p></li></ul>$en$,
 $ar$<p><strong>قسائم شرائية:</strong> قد يتسلّم العضو بين الحين والآخر قسائم شرائية تُضاف إلى رصيده، ويمكنه استخدامها عند الشراء.</p>$ar$,
 $en$<p><strong>Shopping vouchers:</strong> from time to time a member may receive shopping vouchers added to their balance, which can be used when buying.</p>$en$);