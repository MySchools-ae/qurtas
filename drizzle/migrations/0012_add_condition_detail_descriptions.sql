ALTER TABLE public.souq_conditions
  ADD COLUMN detail_desc_ar text NOT NULL DEFAULT '',
  ADD COLUMN detail_desc_en text NOT NULL DEFAULT '';

UPDATE public.souq_conditions SET icon = 'pinhole', name_ar = 'هناك أثر لدبوس', name_en = 'Trace of pin hole', detail_desc_ar = 'تظهر على الورقة النقدية ثقوب صغيرة ناتجة عن تثبيتها بدبوس.', detail_desc_en = 'There are traces of a pin hole on the banknote.' WHERE id = 1;
UPDATE public.souq_conditions SET icon = 'writing', name_ar = 'هناك أثر لكتابة', name_en = 'Trace of writing', detail_desc_ar = 'توجد آثار كتابة يدوية واضحة على الورقة النقدية.', detail_desc_en = 'There are visible traces of handwriting on the banknote.' WHERE id = 2;
UPDATE public.souq_conditions SET icon = 'dirt', name_ar = 'هناك أثر لأوساخ', name_en = 'There is a trace of dirt', detail_desc_ar = 'يمكن ملاحظة أثر للأوساخ على الورقة النقدية.', detail_desc_en = 'A noticeable trace of dirt can be seen on the banknote.' WHERE id = 3;
UPDATE public.souq_conditions SET icon = 'center-fold', name_ar = 'طية في المنتصف', name_en = 'Fold trace in the middle', detail_desc_ar = 'هناك أثر لطية في المنتصف، وقد تكون أفقية أو عمودية.', detail_desc_en = 'There is a fold in the middle, which may be horizontal or vertical.' WHERE id = 4;

INSERT INTO public.souq_conditions (icon, name_ar, name_en, detail_desc_ar, detail_desc_en)
SELECT * FROM (VALUES
  ('special-serial', 'رقم تسلسلي مميز أو متسلسل', 'A unique serial number or sequence', 'رقم تسلسلي مميز أو متسلسل، مثل 01111111111 أو 25599552، أو رقم تسلسلي صغير مثل 784.', 'A unique or sequential serial number, such as 01111111111 or 25599552, or a low serial number such as 784.'),
  ('polymer', 'عملة بلاستيكية (بوليمير)', 'Polymer banknote', 'ورقة نقدية مصنوعة من مادة البوليمير.', 'A banknote made from polymer.'),
  ('security-tape', 'شريط أمني', 'Security tape', 'ورقة نقدية تحوي شريطاً أمنياً للحماية، غالباً باللون الفضي.', 'A banknote with a security thread or tape, usually silver in colour.'),
  ('stamp', 'ختم', 'Stamp (Seal)', 'ورقة نقدية أضيف إليها ختم لإخفاء المحتوى أو تعديله.', 'A banknote to which a stamp or seal has been added, sometimes to hide or modify content.'),
  ('governor-signature', 'توقيع الحاكم', 'Signature of the Governor', 'ورقة نقدية تحمل توقيع شخصية مشهورة مثل رئيس الدولة أو حاكم المصرف.', 'A banknote signed by a prominent person, such as a president or governor.'),
  ('highlighter', 'قلم تمييز ملون', 'Highlighter marker', 'توجد آثار كتابة بقلم تمييز ملون فسفوري.', 'There are marks made with a coloured highlighter.'),
  ('light-ink', 'هناك أثر خفيف للحبر', 'There is a mild impact of ink', 'توجد آثار بقع حبر صغيرة على الورقة النقدية.', 'There are small traces of ink on the banknote.'),
  ('heavy-ink', 'هناك أثر واضح للحبر', 'Noticeable impact of ink', 'يوجد أثر واضح للحبر في منطقة كبيرة من الورقة النقدية.', 'There are visible ink marks covering a larger area of the banknote.'),
  ('adhesive', 'هناك آثار مادة لاصقة', 'Traces of adhesive', 'يوجد أثر للغراء أو مادة لاصقة على الورقة النقدية.', 'There is a trace of glue or adhesive on the banknote.'),
  ('burn', 'هناك أثر للحرق', 'There is a trace of burn', 'تظهر على الورقة النقدية آثار حرق بسبب اللهب.', 'There are traces of flame or burn damage on the banknote.'),
  ('rounded-corner', 'زاوية أو أكثر ليست حادة', 'One or more angles are not sharp', 'زوايا الورقة النقدية ليست قائمة بدرجة 90.', 'One or more corners of the banknote are not sharp 90-degree angles.'),
  ('folds', 'هناك أثر لطيات', 'Trace of folds', 'توجد طيات واضحة على الورقة النقدية.', 'Clearly visible folds are present on the banknote.'),
  ('serrated', 'هوامش مسننة', 'Serrated margins', 'الهوامش غير مستقيمة وتحتوي على مسننات.', 'The margins are uneven or serrated rather than straight.'),
  ('not-flat', 'غير مسطحة ومتعرجة', 'Not flat surface', 'لا تبدو العملة مسطحة، بل يبدو سطحها متعرجاً.', 'The banknote is not flat and has a rippled or uneven surface.'),
  ('ruptured', 'ممزقة', 'Ruptured', 'العملة ممزقة وقد تفقد بعض أجزائها.', 'The banknote is torn and may be missing some parts.'),
  ('uncut', 'غير مقطوعة', 'Un-Cut', 'أوراق نقدية غير مقطوعة وتبقى ضمن ورقة واحدة.', 'An uncut sheet containing multiple banknotes.'),
  ('stapler-holes', 'هناك أثر لثقوب (دباسة)', 'Trace of stapler holes', 'توجد آثار ثقوب ناتجة عن استخدام دباسة الأوراق.', 'There are holes caused by stapling the banknote.'),
  ('puncture', 'هناك أثر لثقب واسع', 'Trace of puncture holes', 'توجد آثار ثقب واسع ناتج عن استخدام أداة لثقب الأوراق.', 'There are larger puncture holes made by a piercing tool.'),
  ('limited', 'عرض حصري أو آخر نسخة متوفرة', 'Limited offer or last piece', 'عرض حصري أو آخر نسخة متوفرة من القطعة.', 'A limited offer or the last available piece.'),
  ('special-choice', 'خياراً مميزاً', 'Special choice', 'ننصح باقتناء هذه العملة لأنها خيار مميز.', 'We recommend this banknote as a special choice for a collection.'),
  ('withdrawn', 'توقف التداول / إصدار قديم', 'Stopped trading / old issue', 'ورقة نقدية لم تعد متداولة أو لا يمكن استخدامها في السوق.', 'A banknote that is no longer circulated or accepted in the market.'),
  ('rare', 'نادرة', 'Rare', 'ورقة نقدية نادرة وقد يصعب العثور عليها.', 'A rare banknote that can be difficult to find.'),
  ('replacement', 'إحلال', 'Replacement', 'ورقة نقدية صدرت لإحلال ورقة أخرى أثناء الطباعة.', 'A replacement banknote issued to replace another note during production.'),
  ('memorial', 'عملة ترفيهية أو تذكارية', 'Fun or memorial issue', 'عملة طبعت لغرض ترفيهي أو تذكاري.', 'A banknote issued for fun or commemorative purposes.'),
  ('certificate', 'مع شهادة تقييم', 'With certificate', 'ورقة نقدية مرفقة بشهادة تقييم.', 'A banknote accompanied by a grading certificate.'),
  ('shipping-refund', 'استرجع قيمة الشحن', 'Get back your shipping charge', 'استرجع قيمة الشحن حتى 50 درهماً كقسيمة شرائية.', 'Get back your shipping charge up to AED 50 as a purchase coupon.')
) AS v(icon, name_ar, name_en, detail_desc_ar, detail_desc_en)
WHERE NOT EXISTS (SELECT 1 FROM public.souq_conditions c WHERE c.name_en = v.name_en);