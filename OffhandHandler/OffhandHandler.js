// OffhandHandler.js - 副手处理插件
// 依赖: LeviLamina 1.9.5, BDS 1.21.132

const ll = require('ll');
const mc = ll.exports;

// 插件信息
const PLUGIN_NAME = 'OffhandHandler';
const PLUGIN_VERSION = '1.0.0';

// 配置
let config = {
    enabled: true,
    fallbackToSneak: true,
    silentCommands: true,
    whitelist: {
        items: [
            "minecraft:torch",
            "minecraft:shears",
            "minecraft:water_bucket",
            "minecraft:lava_bucket",
            "minecraft:flint_and_steel",
            "minecraft:ender_pearl",
            "minecraft:snowball",
            "minecraft:egg",
            "minecraft:arrow",
            "minecraft:firework_rocket"
        ],
        enableAll: false
    },
    offhandUse: {
        enabled: true,
        priority: "mainhand_first" // mainhand_first, offhand_only
    }
};

// 状态变量
let cppPluginLoaded = false;
let registerCallback = null;
let unregisterCallback = null;
let isHookInstalled = null;

// 玩家双击潜行检测
let sneakTimes = new Map(); // 存储玩家最近潜行时间

// 获取所有在线玩家的函数（根据实际API调整）
function getOnlinePlayers() {
    try {
        // 方法1：通过Level获取
        let level = mc.getLevel();
        if (level) {
            return level.getPlayers();
        }
        
        // 方法2：直接获取玩家列表
        return mc.getOnlinePlayers ? mc.getOnlinePlayers() : [];
    } catch (e) {
        log("§c[OffhandHandler] 获取玩家列表失败: " + e.message);
        return [];
    }
}

// 尝试加载C++插件
function loadCppPlugin() {
    try {
        // 尝试导入C++插件函数
        registerCallback = ll.imports("FKeyListener", "RegisterFKeyCallback");
        unregisterCallback = ll.imports("FKeyListener", "UnregisterFKeyCallback");
        isHookInstalled = ll.imports("FKeyListener", "IsFKeyHookInstalled");
        
        if (registerCallback && unregisterCallback) {
            cppPluginLoaded = true;
            
            // 注册无参数回调
            registerCallback(PLUGIN_NAME, () => {
                // 获取所有在线玩家
                let players = getOnlinePlayers();
                if (players && players.length > 0) {
                    // 处理第一个在线玩家（通常是焦点玩家）
                    // 也可以遍历所有玩家，根据需求决定
                    onFKeyPressed(players[0]);
                }
            });
            
            log("§a[OffhandHandler] 成功连接C++ F键监听插件");
            return true;
        }
    } catch (e) {
        log("§e[OffhandHandler] 无法加载C++插件: " + e.message);
    }
    
    cppPluginLoaded = false;
    return false;
}

// F键按下处理
function onFKeyPressed(player) {
    if (!config.enabled) return;
    if (!player || !player.isOnline()) return;
    
    // 执行副手交换
    swapOffhand(player);
}

// 副手交换逻辑
function swapOffhand(player) {
    try {
        // 获取玩家主副手物品
        let mainhand = player.getHand();
        let offhand = player.getOffhand();
        
        // 检查是否需要交换
        if (!mainhand.isEmpty() || !offhand.isEmpty()) {
            // 执行交换
            let success = forceSwapOffhand(player);
            
            if (success) {
                // 可选: 播放音效或粒子效果
                // player.playSound("random.orb");
            }
        }
    } catch (e) {
        log("§c[OffhandHandler] 交换副手时出错: " + e.message);
    }
}

// 强制交换副手物品
function forceSwapOffhand(player) {
    try {
        let playerName = player.getName();
        let mainhand = player.getHand();
        let offhand = player.getOffhand();
        
        // 保存物品数据
        let mainhandData = mainhand.save();
        let offhandData = offhand.save();
        
        // 使用命令强制交换
        let commands = [];
        
        // 清空副手
        commands.push(`replaceitem entity "${playerName}" slot.weapon.offhand 0 air`);
        
        // 将主手物品放入副手
        if (!mainhand.isEmpty()) {
            let itemName = mainhand.getName();
            let count = mainhand.getCount();
            let aux = mainhand.getAux();
            let nbt = mainhand.getNbt();
            
            if (nbt) {
                // 带NBT的物品
                commands.push(`replaceitem entity "${playerName}" slot.weapon.offhand 0 ${itemName} ${count} ${aux} ${JSON.stringify(nbt)}`);
            } else {
                commands.push(`replaceitem entity "${playerName}" slot.weapon.offhand 0 ${itemName} ${count} ${aux}`);
            }
        }
        
        // 将原副手物品放入主手
        if (!offhand.isEmpty()) {
            let itemName = offhand.getName();
            let count = offhand.getCount();
            let aux = offhand.getAux();
            let nbt = offhand.getNbt();
            
            if (nbt) {
                commands.push(`replaceitem entity "${playerName}" slot.weapon.mainhand 0 ${itemName} ${count} ${aux} ${JSON.stringify(nbt)}`);
            } else {
                commands.push(`replaceitem entity "${playerName}" slot.weapon.mainhand 0 ${itemName} ${count} ${aux}`);
            }
        }
        
        // 静默执行命令
        commands.forEach(cmd => {
            if (config.silentCommands) {
                mc.runcmdEx(cmd); // runcmdEx不会输出到聊天栏
            } else {
                mc.runcmd(cmd);
            }
        });
        
        return true;
    } catch (e) {
        log("§c[OffhandHandler] 强制交换失败: " + e.message);
        return false;
    }
}

// 双击潜行备用方案
function setupDoubleSneakFallback() {
    if (!config.fallbackToSneak) return;
    
    // 监听玩家潜行事件
    mc.listen("onSneak", (player, isSneaking) => {
        if (!isSneaking || !config.enabled) return;
        
        let playerName = player.getName();
        let currentTime = Date.now();
        
        if (sneakTimes.has(playerName)) {
            let lastTime = sneakTimes.get(playerName);
            // 500ms内双击潜行触发交换
            if (currentTime - lastTime < 500) {
                swapOffhand(player);
                sneakTimes.delete(playerName);
            } else {
                sneakTimes.set(playerName, currentTime);
            }
        } else {
            sneakTimes.set(playerName, currentTime);
            
            // 超时清除
            setTimeout(() => {
                if (sneakTimes.has(playerName)) {
                    sneakTimes.delete(playerName);
                }
            }, 600);
        }
    });
}

// 背包拖拽监听
function setupInventoryListener() {
    // 监听背包物品移动事件
    mc.listen("onInventoryChange", (player, slot, oldItem, newItem) => {
        if (!config.enabled) return;
        
        // 检测是否拖拽到副手槽（槽位36通常代表副手槽）
        // 不同版本可能不同，可根据需要调整
        if (slot === 36) {
            // 检查是否为有效物品
            if (!newItem.isEmpty()) {
                // 强制将物品放入副手
                forcePutInOffhand(player, newItem);
            }
        }
    });
}

// 强制放入副手
function forcePutInOffhand(player, item) {
    try {
        let playerName = player.getName();
        let itemName = item.getName();
        let count = item.getCount();
        let aux = item.getAux();
        let nbt = item.getNbt();
        
        let cmd;
        if (nbt) {
            cmd = `replaceitem entity "${playerName}" slot.weapon.offhand 0 ${itemName} ${count} ${aux} ${JSON.stringify(nbt)}`;
        } else {
            cmd = `replaceitem entity "${playerName}" slot.weapon.offhand 0 ${itemName} ${count} ${aux}`;
        }
        
        if (config.silentCommands) {
            mc.runcmdEx(cmd);
        } else {
            mc.runcmd(cmd);
        }
        
        log(`§a[OffhandHandler] 已强制将 ${itemName} 放入 ${playerName} 的副手`);
    } catch (e) {
        log(`§c[OffhandHandler] 强制放入失败: ${e.message}`);
    }
}

// 副手物品使用辅助
function setupOffhandUseHelper() {
    if (!config.offhandUse.enabled) return;
    
    // 监听玩家使用物品事件
    mc.listen("onUseItem", (player, item) => {
        if (!config.enabled) return;
        
        // 检查主手是否有物品
        let mainhand = player.getHand();
        
        // 如果主手为空或设置为优先使用副手
        if (mainhand.isEmpty() || config.offhandUse.priority === "offhand_only") {
            let offhand = player.getOffhand();
            
            // 检查副手物品是否在白名单中
            if (!offhand.isEmpty()) {
                let itemName = offhand.getName();
                let isWhitelisted = config.whitelist.enableAll || 
                                   config.whitelist.items.includes(itemName);
                
                if (isWhitelisted) {
                    // 模拟使用副手物品
                    simulateOffhandUse(player, offhand);
                }
            }
        }
    });
}

// 模拟副手物品使用
function simulateOffhandUse(player, offhandItem) {
    let itemName = offhandItem.getName();
    
    // 根据物品类型模拟使用
    switch (itemName) {
        case "minecraft:torch":
        case "minecraft:shears":
        case "minecraft:water_bucket":
        case "minecraft:lava_bucket":
        case "minecraft:flint_and_steel":
        case "minecraft:ender_pearl":
        case "minecraft:snowball":
        case "minecraft:egg":
        case "minecraft:arrow":
        case "minecraft:firework_rocket":
            // 触发物品使用事件
            player.useItem(offhandItem);
            log(`§a[OffhandHandler] 已使用副手物品: ${itemName}`);
            break;
        default:
            if (config.whitelist.enableAll) {
                player.useItem(offhandItem);
                log(`§a[OffhandHandler] 已使用副手物品: ${itemName}`);
            }
    }
}

// 加载配置文件
function loadConfig() {
    try {
        let configData = ll.readFile("plugins/OffhandHandler/config.json");
        if (configData) {
            let userConfig = JSON.parse(configData);
            config = { ...config, ...userConfig };
            log("§a[OffhandHandler] 配置文件加载成功");
        }
    } catch (e) {
        log("§e[OffhandHandler] 无法加载配置文件，使用默认配置");
        saveConfig(); // 保存默认配置
    }
}

// 保存配置文件
function saveConfig() {
    try {
        ll.writeFile("plugins/OffhandHandler/config.json", JSON.stringify(config, null, 2));
    } catch (e) {
        log("§c[OffhandHandler] 保存配置文件失败: " + e.message);
    }
}

// 日志函数
function log(message) {
    console.log(message);
}

// 插件启用
function onEnable() {
    log("§a[OffhandHandler] 正在加载...");
    
    // 加载配置
    loadConfig();
    
    // 尝试加载C++插件
    if (!loadCppPlugin()) {
        log("§e[OffhandHandler] 使用备用双击潜行方案");
        setupDoubleSneakFallback();
    }
    
    // 设置背包监听
    setupInventoryListener();
    
    // 设置副手使用辅助
    setupOffhandUseHelper();
    
    log(`§a[OffhandHandler] v${PLUGIN_VERSION} 已启用`);
}

// 插件禁用
function onDisable() {
    // 注销C++插件回调
    if (cppPluginLoaded && unregisterCallback) {
        unregisterCallback(PLUGIN_NAME);
    }
    
    // 清理双击潜行检测数据
    sneakTimes.clear();
    
    log("§a[OffhandHandler] 已禁用");
}

// 注册插件生命周期
ll.registerPlugin(PLUGIN_NAME, PLUGIN_VERSION, onEnable, onDisable);

// 导出模块
module.exports = {
    swapOffhand,
    forceSwapOffhand
};