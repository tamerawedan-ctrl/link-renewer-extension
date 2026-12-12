// Link Renewer (Fixed) - Uses setUrl for Gopeed 2.x
gopeed.events.onError(async (ctx) => {
    const task = ctx.task;
    if (!task || !task.meta || !task.meta.name) return;

    const fileName = task.meta.name;
    gopeed.logger.info(`[Link Renewer] Error detected for: ${fileName}`);

    // 1. حاول جلب رابط جديد من التخزين (يمكنك تعبئته يدوياً عبر إعدادات الإكستنشن أو آلية أخرى)
    const newUrl = gopeed.storage.get('renew_' + fileName);
    
    if (newUrl) {
        gopeed.logger.info(`[Link Renewer] Found new URL for ${fileName}. Updating task...`);
        
        // 2. استخدم الدالة الصحيحة: setUrl
        task.meta.req.setUrl(newUrl);
        
        // 3. استئناف المهمة
        task.continue();
        
        // 4. تنظيف التخزين
        gopeed.storage.remove('renew_' + fileName);
        gopeed.logger.info(`[Link Renewer] Task resumed: ${fileName}`);
    } else {
        gopeed.logger.warn(`[Link Renewer] No new URL found for: ${fileName}. Manual update needed.`);
    }
});
