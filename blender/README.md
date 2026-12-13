# 廚房場景與角色素材

此組素材依參考圖的構圖重新創作，包含昏暗瓷磚廚房、高架、燈具、盤子堆、碗，以及背向鏡頭伸手的廚師角色。不是參考作品的模型或貼圖。

- `chef_kitchen_scene.glb`：供遊戲引擎匯入的場景，包含角色、環境道具、材質與 `Chef_Reach_Looping` / `Chef_Idle_Breath` 動畫。
- `chef_kitchen_scene.blend`：可在 Blender 編輯的原始場景。
- `chef_kitchen_preview.png`：場景預覽圖。
- `create_kitchen_scene.py`：重新產生並輸出以上檔案的腳本（Blender 5.3）。

角色物件命名以 `CHAR_Chef_` 開頭；`CHAR_Chef_Root` 是角色根節點，`CHAR_Chef_RightReach_Pivot` 是伸手動畫控制點。可在 Blender Dope Sheet 編輯動畫，也可在 Godot 匯入 GLB 後透過 AnimationPlayer 播放。將 GLB 複製到 Godot 專案的 `res://` 資料夾，等待匯入完成，再把場景實例化到遊戲關卡中。
