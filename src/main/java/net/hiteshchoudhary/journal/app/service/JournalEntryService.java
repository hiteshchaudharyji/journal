package net.hiteshchoudhary.journal.app.service;

import net.hiteshchoudhary.journal.app.entity.JournalEntry;
import net.hiteshchoudhary.journal.app.repo.JournalEntryRepository;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class JournalEntryService {

    private final JournalEntryRepository journalEntryRepository;

    public JournalEntryService(JournalEntryRepository journalEntryRepository) {
        this.journalEntryRepository = journalEntryRepository;
    }

    public JournalEntry saveEntry(JournalEntry journalEntry) {
        if (journalEntry.getDate() == null) {
            journalEntry.setDate(LocalDateTime.now());
        }
        return journalEntryRepository.save(journalEntry);
    }

    public List<JournalEntry> getAll() {
        return journalEntryRepository.findAll();
    }

    public Optional<JournalEntry> findById(@NonNull String id) {
        return journalEntryRepository.findById(id);
    }

    public boolean deleteById(@NonNull String id) {
        if (!journalEntryRepository.existsById(id)) {
            return false;
        }
        journalEntryRepository.deleteById(id);
        return true;
    }
}
