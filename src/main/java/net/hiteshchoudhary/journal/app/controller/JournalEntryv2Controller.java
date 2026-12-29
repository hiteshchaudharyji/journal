package net.hiteshchoudhary.journal.app.controller;

import net.hiteshchoudhary.journal.app.entity.JournalEntry;
import net.hiteshchoudhary.journal.app.service.JournalEntryService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/journal")
public class JournalEntryv2Controller {

    private final JournalEntryService journalEntryService;

    public JournalEntryv2Controller(JournalEntryService journalEntryService) {
        this.journalEntryService = journalEntryService;
    }

    @GetMapping
    public List<JournalEntry> getAll() {
        return journalEntryService.getAll();
    }

    @PostMapping
    public ResponseEntity<JournalEntry> createEntry(@RequestBody JournalEntry myEntry) {
        JournalEntry saved = journalEntryService.saveEntry(myEntry);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @GetMapping("/id/{myId}")
    public ResponseEntity<JournalEntry> getJournalEntryById(@NonNull @PathVariable String myId) {
        Optional<JournalEntry> entry = journalEntryService.findById(myId);
        return entry.map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/id/{myId}")
    public ResponseEntity<JournalEntry> updateEntryById(@NonNull @PathVariable String myId, @RequestBody JournalEntry newEntry) {
        Optional<JournalEntry> existingOpt = journalEntryService.findById(myId);
        if (!existingOpt.isPresent()) {
            return ResponseEntity.notFound().build();
        }
        JournalEntry existing = existingOpt.get();
        if (newEntry.getTitle() != null && !newEntry.getTitle().trim().isEmpty()) {
            existing.setTitle(newEntry.getTitle());
        }
        if (newEntry.getContent() != null && !newEntry.getContent().trim().isEmpty()) {
            existing.setContent(newEntry.getContent());
        }
        JournalEntry updated = journalEntryService.saveEntry(existing);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/id/{myId}")
    public ResponseEntity<Void> deleteEntryById(@NonNull @PathVariable String myId) {
        if (!journalEntryService.deleteById(myId)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }
}
