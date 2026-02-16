#include "FKeyHook.h"
#include <ll/api/io/Logger.h>
#include <ll/api/io/LoggerRegistry.h>
#include <ll/api/mod/Mod.h>           // 添加 Mod 类型定义

// 官方文档要求的 C 风格导出函数
extern "C" {
    __declspec(dllexport) bool ll_mod_load(ll::mod::Mod& mod) {
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        logger->info("FKeyListener插件正在加载...");
        return true;
    }
    
    __declspec(dllexport) bool ll_mod_enable(ll::mod::Mod& mod) {
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        logger->info("FKeyListener插件已启用");
        FKeyHook::getInstance().installHook();
        return true;
    }
    
    __declspec(dllexport) bool ll_mod_disable(ll::mod::Mod& mod) {
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        logger->info("FKeyListener插件已禁用");
        FKeyHook::getInstance().uninstallHook();
        return true;
    }
    
    __declspec(dllexport) bool ll_mod_unload(ll::mod::Mod& mod) {
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        logger->info("FKeyListener插件正在卸载...");
        return true;
    }
    
    // 导出函数供JS插件调用
    __declspec(dllexport) void RegisterFKeyCallback(const char* pluginName, void (*callback)()) {
        auto logger = ll::io::LoggerRegistry::getInstance().getOrCreate("FKeyListener");
        
        if (!pluginName || !callback) {
            logger->error("RegisterFKeyCallback: 无效参数");
            return;
        }
        
        FKeyHook::getInstance().registerCallback(pluginName, callback);
        logger->info("插件 {} 已注册F键回调", pluginName);
    }
    
    __declspec(dllexport) void UnregisterFKeyCallback(const char* pluginName) {
        if (!pluginName) return;
        FKeyHook::getInstance().unregisterCallback(pluginName);
    }
    
    __declspec(dllexport) bool IsFKeyHookInstalled() {
        return FKeyHook::getInstance().isHookInstalled();
    }
}