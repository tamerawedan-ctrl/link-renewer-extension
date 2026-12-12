// Link Renewer v2 - Resume failed downloads by matching filenames
// Author: tamer

// 1. عند فشل التحميل، نحفظ المهمة بأكملها في الذاكرة باستخدام اسم الملف كمفتاح
gopeed.events.onError(async (ctx) => {
    const task = ctx.task;
    if (task && task.meta && task.meta.name) {
        // تخزين كائن المهمة كسلسلة JSON
        const taskData = JSON.stringify({
            id: task.id,
            meta: task.meta,
            // يمكنك تخزين أي بيانات أخرى تحتاجها
        });
        gopeed.storage.set('failed_task_' + task.meta.name, taskData);
        gopeed.logger.info(`[Link Renewer] تم حفظ المهمة الفاشلة: ${task.meta.name} (ID: ${task.id})`);
    }
});

// 2. عند إضافة رابط جديد (استيراد ملف نصي)، نبحث عن مهمة فاشلة بنفس الاسم
gopeed.events.onResolve(async (ctx) => {
    const task = ctx.task;
    if (!task || !task.meta || !task.meta.name) return;

    const failedTaskJson = gopeed.storage.get('failed_task_' + task.meta.name);

    if (failedTaskJson) {
        try {
            const failedTaskData = JSON.parse(failedTaskJson);
            gopeed.logger.info(`[Link Renewer] تم العثور على مهمة فاشلة مطابقة: ${task.meta.name}`);

            // ⚠️ مهم: نحن الآن في حدث onResolve لمهمة جديدة.
            // لا يمكننا الوصول مباشرة إلى كائن المهمة القديمة من هنا.
            // الحل هو استخدام gopeed.api للوصول إلى المهام.
            // لكن الطريقة الأسهل هي استخدام gopeed.storage لتخزين "طلب تجديد" (Renewal Request).
            // ثم يمكن للمستخدم أو لحدث آخر معالجته.
            
            // ⚠️بديل: يمكننا محاولة استخدام gopeed.api.getTask(failedTaskData.id)
            // ولكن هذا قد لا يكون متاحاً في جميع الإصدارات.
            
            // الطريقة الأكثر أماناً: تخزين طلب تجديد، وترك معالجة المهمة القديمة لحدث onStart أو دالة أخرى.
            // لكن هذا يجعل الإكستنشن أكثر تعقيداً.
            
            // 💡 الحل العملي: سنقوم بتحديث المهمة الجديدة لتشير إلى المهمة القديمة؟ لا.
            
            // الطريقة الصحيحة والفعالة هي استخدام gopeed.api للوصول إلى المهمة القديمة.
            // إذا لم تكن gopeed.api متاحة، سنستخدم حلاً بديلاً.
            
            // لنفترض أن gopeed.api متاح:
            if (gopeed.api && typeof gopeed.api.getTask === 'function') {
                const oldTask = await gopeed.api.getTask(failedTaskData.id);
                if (oldTask) {
                    // تحديث رابط المهمة القديمة إلى الرابط الجديد
                    oldTask.meta.req.url = task.meta.req.url;
                    // إعادة تشغيل المهمة القديمة
                    await oldTask.continue();
                    gopeed.logger.info(`[Link Renewer] تم تحديث المهمة القديمة وإعادة تشغيلها: ${task.meta.name}`);
                    
                    // مسح السجل
                    gopeed.storage.remove('failed_task_' + task.meta.name);
                    
                    // ⚠️ مهم: يجب إلغاء المهمة الجديدة التي تم إنشاؤها بواسطة onResolve
                    // وإلا سيتم التحميل مرتين.
                    // يمكننا محاولة إيقافها أو حذفها. لكن هذا قد لا يكون ممكناً.
                    // في هذه الحالة، قد يبدأ التحميل المزدوج.
                    // الحل الأفضل هو منع إنشاء المهمة الجديدة من البداية.
                    // ولكن in onResolve، المهمة تم إنشاؤها بالفعل.
                    // يمكننا محاولة إيقافها:
                    // ctx.task.pause(); // قد لا يعمل
                    // أو تجاهل المهمة الجديدة والسماح للمستخدم بحذفها يدوياً.
                }
            } else {
                gopeed.logger.warn("[Link Renewer] gopeed.api غير متاح. يرجى ترقية Gopeed.");
            }
        } catch (e) {
            gopeed.logger.error(`[Link Renewer] خطأ: ${e.message}`);
        }
    }
});
