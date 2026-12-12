// Link Renewer Extension for Gopeed
// Author: tamer

// 1. عندما يفشل أي تحميل، نقوم بحفظ اسم الملف ومساره في الذاكرة
gopeed.events.onError(async (ctx) => {
    const task = ctx.task;
    if (task.meta && task.meta.name && task.meta.opt && task.meta.opt.path) {
        const record = {
            name: task.meta.name,
            path: task.meta.opt.path, // مسار الحفظ القديم
            url: task.meta.req.url
        };
        // حفظ البيانات باستخدام اسم الملف كمفتاح
        gopeed.storage.set('failed_' + task.meta.name, JSON.stringify(record));
        gopeed.logger.info(`[Link Renewer] تم حفظ بيانات الملف الفاشل: ${task.meta.name}`);
    }
});

// 2. عندما تقوم أنت بإضافة الروابط الجديدة (استيراد ملف text)، يتم تفعيل هذا الجزء
gopeed.events.onResolve(async (ctx) => {
    const task = ctx.task;
    if (task.meta && task.meta.name) {
        const failedRecordStr = gopeed.storage.get('failed_' + task.meta.name);

        // إذا وجدنا ملفاً فاشلاً سابقاً بنفس الاسم
        if (failedRecordStr) {
            try {
                const failedRecord = JSON.parse(failedRecordStr);

                // نغير مسار الحفظ للمهمة الجديدة ليكون نفس مسار المهمة القديمة
                // هذا سيجعل Gopeed يتعرف على الملف المؤقت القديم ويستأنف منه فوراً
                task.meta.opt.path = failedRecord.path;

                gopeed.logger.info(`[Link Renewer] تم العثور على تطابق! جاري استئناف التحميل للملف: ${task.meta.name}`);

                // مسح السجل بعد تجديده بنجاح
                gopeed.storage.delete('failed_' + task.meta.name);
            } catch (e) {
                gopeed.logger.error(`[Link Renewer] خطأ أثناء معالجة الملف ${task.meta.name}: ${e.message}`);
            }
        }
    }
});